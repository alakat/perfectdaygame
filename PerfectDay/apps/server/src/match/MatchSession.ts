// T2.2 (HU-021, HU-022, HU-023): lógica de la partida SEPARADA de la clase Room de Colyseus (DEC-029),
// pura y testeable sin red. Recibe texto de los clientes y devuelve entregas (a quién, qué mensaje).
// DEC-003: el servidor valida toda intención; DEC-009: la fuente de verdad es el registro de eventos;
// DEC-008: la semilla y el generador viven solo aquí.
import { stableHash, type Catalog, type GameMap, type Side } from "@perfectday/content";
import {
  PROTOCOL_VERSION,
  applyMatchEvent,
  parseClientMessage,
  redactEvents,
  publicView,
  redactState,
  type MatchEvent,
  type RoomEvent,
  type ServerMessage,
} from "@perfectday/protocol";
import {
  RULES_CORE_VERSION,
  advance,
  applyAll,
  initMatch,
  step,
  type ArmyInput,
  type Intent,
  type MatchState,
} from "@perfectday/rules-core";
import { RECORD_FORMAT, RECORD_FORMAT_VERSION, type MatchRecord } from "./record";

/** Destino de una entrega: un asiento concreto o todos los conectados. */
export interface Delivery {
  readonly to: Side | "all";
  readonly msg: ServerMessage;
}

export interface MatchSessionOptions {
  readonly matchId: string;
  readonly catalog: Catalog;
  readonly catalogHash: string;
  readonly map: GameMap;
  readonly armies: readonly ArmyInput[];
  readonly seed: number;
  /** Instantánea cada N eventos (resincronización de quien vuelve). */
  readonly snapshotEvery?: number;
  readonly now?: () => string;
}

interface Seat {
  readonly side: Side;
  name: string;
  /** Último seq de intención aceptado (idempotencia, ESP-002 §4). */
  lastSeq: number;
  connected: boolean;
}

interface AcceptedIntent {
  readonly side: Side;
  readonly seq: number;
  readonly eventIndex: number;
  readonly at: string;
  readonly intent: Intent;
}

const SIDES: readonly Side[] = ["A", "B"];
const other = (s: Side): Side => (s === "A" ? "B" : "A");

export class MatchSession {
  readonly matchId: string;
  readonly seed: number;
  readonly createdAt: string;
  private readonly catalog: Catalog;
  private readonly catalogHash: string;
  private readonly map: GameMap;
  private readonly armies: readonly ArmyInput[];
  private readonly snapshotEvery: number;
  private readonly now: () => string;

  private readonly seats: Record<Side, Seat | undefined> = { A: undefined, B: undefined };
  private matchState: MatchState | null = null;
  /** Registro de eventos con índice global (posición en el array). */
  private readonly log: MatchEvent[] = [];
  private readonly accepted: AcceptedIntent[] = [];
  /** Instantáneas: `index` = número de eventos incluidos (el siguiente evento a aplicar). */
  private readonly snapshots: { index: number; state: MatchState }[] = [];
  private endedAt: string | null = null;

  constructor(o: MatchSessionOptions) {
    this.matchId = o.matchId;
    this.seed = o.seed;
    this.catalog = o.catalog;
    this.catalogHash = o.catalogHash;
    this.map = o.map;
    this.armies = o.armies;
    this.snapshotEvery = o.snapshotEvery ?? 50;
    this.now = o.now ?? (() => new Date().toISOString());
    this.createdAt = this.now();
  }

  // ── Consulta ───────────────────────────────────────────────────────────────
  get state(): MatchState | null {
    return this.matchState;
  }
  get events(): readonly MatchEvent[] {
    return this.log;
  }
  get acceptedCount(): number {
    return this.accepted.length;
  }
  get started(): boolean {
    return this.matchState !== null;
  }
  get ended(): boolean {
    return this.matchState?.status === "ended";
  }
  seatOf(side: Side): Readonly<Seat> | undefined {
    return this.seats[side];
  }
  stateHash(): string | null {
    return this.matchState ? stableHash(this.matchState) : null;
  }

  /** Hash de la vista que reciben los clientes (sin semilla ni generador, DEC-008). */
  publicStateHash(): string | null {
    return this.matchState ? stableHash(publicView(this.matchState)) : null;
  }

  // ── Asientos y presencia ───────────────────────────────────────────────────
  /** Asigna el primer asiento libre (A, luego B). null si la sala está llena. */
  join(name: string): Side | null {
    const side = SIDES.find((s) => !this.seats[s]);
    if (!side) return null;
    this.seats[side] = { side, name, lastSeq: -1, connected: true };
    return side;
  }

  /** Libera un asiento antes de empezar (salida voluntaria en la espera). */
  vacate(side: Side): void {
    if (!this.started) this.seats[side] = undefined;
  }

  get full(): boolean {
    return SIDES.every((s) => !!this.seats[s]);
  }

  /** Bienvenida para quien entra o vuelve: asiento, seq e índice actuales, y presencia de todos. */
  welcome(side: Side): Delivery[] {
    const seat = this.seats[side];
    if (!seat) return [];
    const out: Delivery[] = [
      {
        to: side,
        msg: {
          type: "welcome",
          payload: {
            side,
            playerName: seat.name,
            protocol: PROTOCOL_VERSION,
            matchId: this.matchId,
            lastSeq: seat.lastSeq,
            lastEventSeq: this.log.length - 1,
          },
        },
      },
    ];
    for (const s of SIDES) {
      const st = this.seats[s];
      if (st) out.push({ to: side, msg: this.presenceMsg(st) });
    }
    return out;
  }

  /** Cambio de conexión (caída, vuelta): se avisa al rival (HU-023: 'desconectado' visible). */
  setConnected(side: Side, connected: boolean): Delivery[] {
    const seat = this.seats[side];
    if (!seat || seat.connected === connected) return [];
    seat.connected = connected;
    return [{ to: other(side), msg: this.presenceMsg(seat) }];
  }

  /** Presencia de quien acaba de entrar, para el rival. */
  announce(side: Side): Delivery[] {
    const seat = this.seats[side];
    return seat ? [{ to: other(side), msg: this.presenceMsg(seat) }] : [];
  }

  private presenceMsg(seat: Seat): ServerMessage {
    return {
      type: "presence",
      payload: { side: seat.side, connected: seat.connected, playerName: seat.name },
    };
  }

  // ── Ciclo de partida ───────────────────────────────────────────────────────
  /** Crea la partida con la semilla y difunde los eventos iniciales (ambos asientos ocupados). */
  start(): Delivery[] {
    if (this.started || !this.full) return [];
    const init = initMatch(this.catalog, this.map, this.armies, this.seed);
    const first = advance(init.state, this.catalog);
    return this.commit([...init.events, ...first], applyAll(init.state, first));
  }

  /**
   * Mensaje de un cliente (texto JSON del sobre DEC-004). Procesamiento serie: quien llama (la sala)
   * garantiza que no hay dos llamadas a la vez; aquí todo es síncrono y atómico.
   */
  handle(side: Side, raw: string): Delivery[] {
    const seat = this.seats[side];
    if (!seat) return [];
    const parsed = parseClientMessage(raw);
    if (!parsed.ok) return [reject(side, parsed.seq ?? null, parsed.code, parsed.detail)];
    const m = parsed.message;
    if (m.matchId !== this.matchId) {
      return [reject(side, m.seq, "PARTIDA_DESCONOCIDA", `la sala es ${this.matchId}`)];
    }
    if (m.type === "resync") return this.catchUp(side, m.payload.fromSeq);
    if (m.type !== "intent") {
      // Mensajes de preparación y chat (F3): los gestiona la máquina de estados de T3.2.
      return [reject(side, m.seq, "FASE_INCORRECTA", `${m.type} no se admite en la partida`)];
    }
    return this.handleIntent(seat, m.seq, m.payload.intent as Intent);
  }

  private handleIntent(seat: Seat, seq: number, intent: Intent): Delivery[] {
    const side = seat.side;
    if (seq <= seat.lastSeq) {
      // Idempotencia: duplicado → no se reaplica; se responde con el último seq aceptado.
      return [
        {
          to: side,
          msg: { type: "accepted", payload: { seq, lastSeq: seat.lastSeq, duplicate: true } },
        },
      ];
    }
    const state = this.matchState;
    if (!state) return [reject(side, seq, "SALA_NO_JUGANDO", "falta el rival")];
    if (state.status === "ended") {
      return [reject(side, seq, "PARTIDA_TERMINADA", "la partida ha terminado")];
    }
    // DEC-003: propiedad y turno se comprueban en el servidor antes de llegar al núcleo.
    const unit = state.units[intent.unitId];
    if (unit && unit.side !== side) {
      return [reject(side, seq, "NO_ES_TU_UNIDAD", `${intent.unitId} es del bando ${unit.side}`)];
    }
    const active = state.active ? state.units[state.active.unitId] : undefined;
    if (active && active.side !== side) {
      return [reject(side, seq, "NO_ES_TU_TURNO", `juega ${active.id} (bando ${active.side})`)];
    }
    const r = step(state, intent, this.catalog);
    if (!r.ok) return [reject(side, seq, r.reason, r.message)];
    seat.lastSeq = seq;
    this.accepted.push({ side, seq, eventIndex: this.log.length, at: this.now(), intent });
    return [
      { to: side, msg: { type: "accepted", payload: { seq } } },
      ...this.commit(r.events, r.state),
    ];
  }

  /**
   * Derrota por abandono (HU-023): rules-core no tiene abandono, así que la sala añade al registro su
   * propio evento MatchAbandoned y lo difunde como cualquier otro. No hace nada si la partida no está en juego.
   */
  abandon(side: Side): Delivery[] {
    const state = this.matchState;
    if (!state || state.status === "ended") return [];
    const e: RoomEvent = { type: "MatchAbandoned", side, winner: other(side), reason: "abandono" };
    return this.commit([e], applyMatchEvent(state, e));
  }

  /** Registra, guarda instantánea y prepara la difusión de un lote de eventos ya aplicados. */
  private commit(events: readonly MatchEvent[], state: MatchState): Delivery[] {
    const fromSeq = this.log.length;
    this.log.push(...events);
    this.matchState = state;
    const last = this.snapshots.at(-1)?.index ?? 0;
    if (this.log.length - last >= this.snapshotEvery) {
      this.snapshots.push({ index: this.log.length, state });
    }
    const out: Delivery[] = [
      { to: "all", msg: { type: "events", payload: { fromSeq, events: redactEvents(events) } } },
    ];
    if (state.status === "ended") {
      this.endedAt = this.now();
      out.push({ to: "all", msg: this.endedMsg(state) });
    }
    return out;
  }

  private endedMsg(state: MatchState): ServerMessage {
    return {
      type: "ended",
      payload: {
        winner: state.winner,
        reason: state.endReason ?? "fin",
        lastEventSeq: this.log.length - 1,
      },
    };
  }

  /**
   * Resincronización (ESP-002 §5, DEC-029): `fromSeq` = índice del primer evento que le falta al cliente
   * (= número de eventos que ya tiene). Instantánea más reciente posterior + eventos restantes, y reenvío
   * del fin de partida (los mensajes difundidos durante una caída se pierden).
   */
  catchUp(side: Side, fromSeq: number): Delivery[] {
    const out: Delivery[] = [];
    const n = this.log.length;
    const snap = this.snapshots.findLast((s) => s.index > fromSeq);
    if (fromSeq > n && this.matchState) {
      // El cliente dice tener más de lo que existe: se le reinicia con el estado actual.
      out.push({ to: side, msg: snapshotMsg(this.matchState, n) });
    } else if (snap) {
      out.push({ to: side, msg: snapshotMsg(snap.state, snap.index) });
      out.push(eventsMsg(side, snap.index, this.log.slice(snap.index)));
    } else {
      out.push(eventsMsg(side, fromSeq, this.log.slice(fromSeq)));
    }
    if (this.matchState?.status === "ended")
      out.push({ to: side, msg: this.endedMsg(this.matchState) });
    return out;
  }

  // ── Registro ───────────────────────────────────────────────────────────────
  record(): MatchRecord {
    const s = this.matchState;
    return {
      format: RECORD_FORMAT,
      formatVersion: RECORD_FORMAT_VERSION,
      matchId: this.matchId,
      createdAt: this.createdAt,
      endedAt: this.endedAt,
      protocol: PROTOCOL_VERSION,
      rulesCore: RULES_CORE_VERSION,
      seed: this.seed,
      catalogVersion: this.catalog.version,
      catalogHash: this.catalogHash,
      mapId: this.map.id,
      players: { A: this.seats.A?.name ?? null, B: this.seats.B?.name ?? null },
      armies: this.armies.map((a) => ({ side: a.side, units: a.units.map((u) => ({ ...u })) })),
      intents: this.accepted.map((a) => ({ ...a, intent: { ...a.intent } })),
      events: [...this.log],
      result: s?.status === "ended" ? { winner: s.winner, reason: s.endReason ?? "fin" } : null,
    } as MatchRecord;
  }
}

const reject = (to: Side, seq: number | null, code: string, message: string): Delivery => ({
  to,
  msg: { type: "rejected", payload: { seq, code, message } },
});

// DEC-008: instantáneas y eventos salen sin semilla ni estado del generador.
const snapshotMsg = (state: MatchState, index: number): ServerMessage => ({
  type: "snapshot",
  payload: { state: redactState(state), lastEventSeq: index - 1 },
});

const eventsMsg = (to: Side, fromSeq: number, events: MatchEvent[]): Delivery => ({
  to,
  msg: { type: "events", payload: { fromSeq, events: redactEvents(events) } },
});
