// T3.2 / T3.3 (REQ-032, REQ-033, REQ-034, REQ-037, HU-026..HU-029): máquina de estados de la preparación de partida,
// SEPARADA de la clase Room (DEC-029) y pura: recibe texto de los clientes y el reloj por parámetro, y devuelve
// entregas. LOBBY → INVITADO → ACEPTADO → EJERCITOS → MAPA → DESPLIEGUE → LISTOS → EN_PARTIDA → TERMINADA.
// Cada transición la dispara un mensaje tipado validado con esquema (DEC-004) o el vencimiento de su tiempo límite;
// al llegar a EN_PARTIDA crea la MatchSession de F2 (DEC-031) con los ejércitos y el despliegue validados (DEC-003).
//
// Resolución de los tiempos límite (vuelta al lobby = phase LOBBY con `cancelled` {by: "tiempo"} y sala cerrada):
//   LOBBY (nadie se une), INVITADO (no acepta), EJERCITOS (falta un ejército válido), DESPLIEGUE (falta un
//   despliegue) → cancelación. MAPA → el servidor elige el mapa por defecto (el anfitrión no decidió; nada que
//   perder). LISTOS → empieza la partida (ambos ya confirmaron ejército y despliegue).
import { checkUnitBalance, type Catalog, type Side } from "@perfectday/content";
import {
  DEFAULT_ARMY_RULES,
  autoDeploy,
  deployableCells,
  parseClientMessage,
  validateArmy,
  validateDeployment,
  type Army,
  type ArmyRules,
  type F3ServerMessage,
  type MatchRoomConfig,
  type PrepPhase,
  type PrepState,
  type RejectionDetail,
  type ServerMessage,
} from "@perfectday/protocol";
import type { ArmyInput } from "@perfectday/rules-core";
import type { TimedPhase } from "../config";
import { mapList, type LoadedContent } from "../content";
import { RateLimiter, cleanChatText } from "../lobby/chat";
import { MatchSession } from "./MatchSession";

export type OutMessage = ServerMessage | F3ServerMessage;

/** Entrega: a un asiento o a todos (los asientos del bot se entregan al bot, no por red). */
export interface Out {
  readonly to: Side | "all";
  readonly msg: OutMessage;
}

export interface Participant {
  readonly userId: string;
  readonly alias: string;
  readonly isAi: boolean;
}

type Cell = [number, number];

interface PrepSeat extends Participant {
  readonly side: Side;
  connected: boolean;
  accepted: boolean;
  army: Army | null;
  armyCost: number | null;
  positions: Cell[] | null;
  ready: boolean;
}

export interface PrepSessionOptions {
  readonly matchId: string;
  readonly config: MatchRoomConfig;
  readonly content: LoadedContent;
  /**
   * DEC-036: instantánea de catálogo (catálogo vigente + hash) fijada al empezar la preparación. Ejércitos, bot y
   * partida usan este catálogo. Si falta, el catálogo base de `content` (tests de F3).
   */
  readonly catalog?: { readonly catalog: Catalog; readonly hash: string };
  readonly timeoutsMs: Readonly<Record<TimedPhase, number>>;
  readonly seed: number;
  readonly snapshotEvery?: number;
  readonly chatMax: number;
  readonly chatWindowMs: number;
  /** Reloj en milisegundos (inyectable en tests). */
  readonly now?: () => number;
}

const SIDES: readonly Side[] = ["A", "B"];
const other = (s: Side): Side => (s === "A" ? "B" : "A");
const PREP_ONLY = new Set([
  "accept",
  "decline",
  "cancel",
  "submitArmy",
  "chooseMap",
  "submitDeployment",
  "autoDeploy",
  "ready",
]);
/** Fases en las que la preparación se puede cancelar (antes de jugar). */
const CANCELLABLE = new Set<PrepPhase>([
  "LOBBY",
  "INVITADO",
  "ACEPTADO",
  "EJERCITOS",
  "MAPA",
  "DESPLIEGUE",
  "LISTOS",
]);
/** Fases en las que el rival ya puede ver mi ejército y mi despliegue (REQ-034: tras confirmar ambos). */
const REVEALED = new Set<PrepPhase>(["LISTOS", "EN_PARTIDA", "TERMINADA"]);

export class PrepSession {
  readonly matchId: string;
  readonly config: MatchRoomConfig;
  readonly rules: ArmyRules;
  readonly seed: number;
  /** DEC-036: instantánea de catálogo de esta partida y su hash. */
  readonly catalog: Catalog;
  readonly catalogHash: string;
  private readonly content: LoadedContent;
  private readonly timeoutsMs: Readonly<Record<TimedPhase, number>>;
  private readonly snapshotEvery: number;
  private readonly chat: RateLimiter;
  private readonly now: () => number;

  private readonly seats: Record<Side, PrepSeat | undefined> = { A: undefined, B: undefined };
  phase: PrepPhase = "LOBBY";
  /** Fin del tiempo límite de la fase actual (ms) o null. */
  deadline: number | null = null;
  cancelled: { by: Side | "tiempo"; reason: string } | null = null;
  mapId: string | null = null;
  /** La preparación terminó sin partida: la sala debe devolver a todos al lobby y cerrarse. */
  closed = false;
  match: MatchSession | null = null;
  /** Historial de fases (evidencias y diagnóstico). */
  readonly history: PrepPhase[] = [];

  constructor(o: PrepSessionOptions) {
    this.matchId = o.matchId;
    this.config = o.config;
    this.rules = { ...DEFAULT_ARMY_RULES, ...(o.config.budget ? { budget: o.config.budget } : {}) };
    this.seed = o.seed;
    this.content = o.content;
    this.catalog = o.catalog?.catalog ?? o.content.catalog;
    this.catalogHash = o.catalog?.hash ?? o.content.catalogHash;
    this.timeoutsMs = o.timeoutsMs;
    this.snapshotEvery = o.snapshotEvery ?? 50;
    this.chat = new RateLimiter(o.chatMax, o.chatWindowMs);
    this.now = o.now ?? Date.now;
    this.enter("LOBBY");
  }

  // ── Consulta ───────────────────────────────────────────────────────────────
  seat(side: Side): Readonly<PrepSeat> | undefined {
    return this.seats[side];
  }
  sideOf(userId: string): Side | undefined {
    return SIDES.find((s) => this.seats[s]?.userId === userId);
  }
  get full(): boolean {
    return SIDES.every((s) => !!this.seats[s]);
  }
  /** La partida terminó o la preparación se canceló: los asientos ya no cuentan como partida activa. */
  get finished(): boolean {
    return this.closed || this.phase === "TERMINADA";
  }

  /** Estado de preparación desde el punto de vista de un asiento (mensaje `prep`). */
  view(side: Side): PrepState | null {
    const me = this.seats[side];
    if (!me) return null;
    const rival = this.seats[other(side)];
    const revealed = REVEALED.has(this.phase);
    return {
      phase: this.phase,
      deadline: this.deadline === null ? null : new Date(this.deadline).toISOString(),
      visibility: this.config.visibility,
      code: this.matchId,
      rules: this.rules,
      mapId: this.mapId,
      availableMaps: mapList(this.content),
      me: {
        side,
        alias: me.alias,
        isHost: side === "A",
        accepted: me.accepted,
        army: me.army,
        armyCost: me.armyCost,
        deployed: me.positions !== null,
        ready: me.ready,
        positions: me.positions,
      },
      rival: rival
        ? {
            alias: rival.alias,
            isAi: rival.isAi,
            connected: rival.connected,
            accepted: rival.accepted,
            armyReady: rival.army !== null,
            deployed: rival.positions !== null,
            ready: rival.ready,
            army: revealed ? rival.army : null,
            positions: revealed ? rival.positions : null,
          }
        : null,
      cancelled: this.cancelled,
      catalogHash: this.catalogHash, // DEC-036: el cliente recarga GET /catalog si no coincide
    };
  }

  // ── Asientos y presencia ───────────────────────────────────────────────────
  /** Sienta a un participante (A el anfitrión, B el rival). null si la sala no admite a nadie más. */
  join(p: Participant): { side: Side | null; out: Out[] } {
    if (this.phase !== "LOBBY" || this.closed) return { side: null, out: [] };
    const side = SIDES.find((s) => !this.seats[s]);
    if (!side) return { side: null, out: [] };
    this.seats[side] = {
      ...p,
      side,
      connected: true,
      accepted: side === "A", // el anfitrión acepta al crear; el rival debe aceptar (INVITADO)
      army: null,
      armyCost: null,
      positions: null,
      ready: false,
    };
    if (side === "B") this.enter("INVITADO");
    return { side, out: this.prepAll() };
  }

  /** Caída o vuelta de un asiento (la ventana de reconexión la gestiona la sala). */
  setConnected(side: Side, connected: boolean): Out[] {
    const seat = this.seats[side];
    if (!seat || seat.connected === connected) return [];
    seat.connected = connected;
    if (this.match) return this.match.setConnected(side, connected);
    return this.prepTo(other(side));
  }

  /** Lo que recibe quien vuelve: su estado de preparación y, si se juega, la bienvenida de F2 (resync). */
  rejoin(side: Side): Out[] {
    const out: Out[] = [...this.prepTo(side), ...this.setConnected(side, true)];
    if (this.match) out.push(...this.match.welcome(side));
    return out;
  }

  /**
   * Salida definitiva de un asiento (salida voluntaria o ventana de reconexión agotada): antes de jugar cancela la
   * preparación (ambos al lobby); jugando es derrota por abandono (HU-023).
   */
  leave(side: Side): Out[] {
    if (!this.seats[side] || this.finished) return [];
    if (this.match) {
      return this.afterMatch([
        ...this.match.setConnected(side, false),
        ...this.match.abandon(side),
      ]);
    }
    const alias = this.seats[side]?.alias ?? side;
    return this.cancel(side, `${alias} abandonó la preparación`);
  }

  // ── Mensajes de los clientes ───────────────────────────────────────────────
  handle(side: Side, raw: string): Out[] {
    const seat = this.seats[side];
    if (!seat) return [];
    const parsed = parseClientMessage(raw);
    if (!parsed.ok) return [reject(side, parsed.seq ?? null, parsed.code, parsed.detail)];
    const m = parsed.message;
    if (m.matchId !== this.matchId) {
      return [reject(side, m.seq, "PARTIDA_DESCONOCIDA", `la sala es ${this.matchId}`)];
    }
    if (m.type === "chat") return this.chatMessage(seat, m.seq, m.payload.text);
    if (m.type === "intent" || m.type === "resync") {
      if (!this.match) {
        return m.type === "intent"
          ? [reject(side, m.seq, "SALA_NO_JUGANDO", "la partida no ha empezado")]
          : [];
      }
      return this.afterMatch(this.match.handle(side, raw));
    }
    if (!PREP_ONLY.has(m.type)) return [reject(side, m.seq, "ESQUEMA", `tipo ${m.type}`)];
    const wrong = (expected: string) => [
      reject(
        side,
        m.seq,
        "FASE_INCORRECTA",
        `${m.type} se admite en ${expected}; fase actual ${this.phase}`,
      ),
    ];

    switch (m.type) {
      case "accept":
        if (this.phase !== "INVITADO") return wrong("INVITADO");
        seat.accepted = true;
        if (SIDES.every((s) => this.seats[s]?.accepted)) {
          this.enter("ACEPTADO");
          const out = this.prepAll();
          this.enter("EJERCITOS");
          return [...out, ...this.prepAll()];
        }
        return this.prepAll();
      case "decline":
        if (this.phase !== "INVITADO") return wrong("INVITADO");
        return this.cancel(side, `${seat.alias} rechazó la partida`);
      case "cancel":
        if (!CANCELLABLE.has(this.phase)) return wrong("la preparación");
        return this.cancel(side, `${seat.alias} canceló la partida`);
      case "submitArmy": {
        if (this.phase !== "EJERCITOS") return wrong("EJERCITOS");
        // DEC-003 / REQ-033: el cliente previsualiza con el mismo módulo; aquí se decide.
        const v = this.checkArmy(m.payload.army);
        if (!v.ok) {
          return [
            reject(
              side,
              m.seq,
              v.errors[0]?.code ?? "ESQUEMA",
              v.errors.map((e) => `${e.code}: ${e.message}`).join("; "),
              v.errors.map((e) => ({
                code: e.code,
                message: e.message,
                ...(e.index === undefined ? {} : { index: e.index }),
              })),
            ),
          ];
        }
        seat.army = m.payload.army;
        seat.armyCost = v.cost;
        if (SIDES.every((s) => this.seats[s]?.army)) this.enter("MAPA");
        return this.prepAll();
      }
      case "chooseMap":
        if (this.phase !== "MAPA") return wrong("MAPA");
        if (side !== "A")
          return [reject(side, m.seq, "SOLO_ANFITRION", "el mapa lo elige el anfitrión")];
        return this.chooseMap(m.payload.mapId, side, m.seq);
      case "submitDeployment":
        if (this.phase !== "DESPLIEGUE") return wrong("DESPLIEGUE");
        return this.deploy(seat, m.payload.positions as Cell[], m.seq);
      case "autoDeploy": {
        if (this.phase !== "DESPLIEGUE") return wrong("DESPLIEGUE");
        const map = this.mapId ? this.content.maps.get(this.mapId) : undefined;
        if (!map || !seat.army) return wrong("DESPLIEGUE");
        const cells = autoDeploy(this.catalog, map, side, seat.army.units.length);
        return this.deploy(
          seat,
          cells.map(([x, y]) => [x, y] as Cell),
          m.seq,
        );
      }
      case "ready":
        if (this.phase !== "LISTOS") return wrong("LISTOS");
        seat.ready = true;
        if (SIDES.every((s) => this.seats[s]?.ready)) return this.startMatch();
        return this.prepAll();
    }
    return [];
  }

  /** Vencimiento del tiempo límite de la fase (la sala lo llama al llegar `deadline`). */
  tick(): Out[] {
    if (this.deadline === null || this.now() < this.deadline || this.finished) return [];
    const phase = this.phase;
    if (phase === "MAPA") {
      // Autocompletar: el mapa por defecto si cabe; si no, el primero en el que quepan ambos ejércitos.
      const fits = [this.content.map, ...this.content.maps.values()].find((m) => this.fits(m.id));
      if (fits) return this.chooseMap(fits.id, null, null);
    }
    if (phase === "LISTOS") return this.startMatch();
    return this.cancel("tiempo", `tiempo límite agotado en ${phase}`);
  }

  // ── Interno ────────────────────────────────────────────────────────────────
  private enter(phase: PrepPhase) {
    this.phase = phase;
    this.history.push(phase);
    const t = (this.timeoutsMs as Partial<Record<PrepPhase, number>>)[phase];
    this.deadline = t && t > 0 ? this.now() + t : null;
  }

  private cancel(by: Side | "tiempo", reason: string): Out[] {
    if (this.finished || this.match) return [];
    this.cancelled = { by, reason };
    this.closed = true;
    this.enter("LOBBY");
    this.deadline = null;
    return this.prepAll();
  }

  private fits(mapId: string): boolean {
    const map = this.content.maps.get(mapId);
    if (!map) return false;
    return SIDES.every(
      (s) =>
        deployableCells(this.catalog, map, s).length >= (this.seats[s]?.army?.units.length ?? 0),
    );
  }

  private chooseMap(mapId: string, side: Side | null, seq: number | null): Out[] {
    if (!this.content.maps.has(mapId) || !this.fits(mapId)) {
      if (!side) return this.cancel("tiempo", "ningún mapa admite los ejércitos");
      const why = this.content.maps.has(mapId)
        ? "la zona de despliegue no admite el ejército"
        : "no existe";
      return [reject(side, seq, "MAPA_DESCONOCIDO", `${mapId}: ${why}`)];
    }
    this.mapId = mapId;
    this.enter("DESPLIEGUE");
    return this.prepAll();
  }

  private deploy(seat: PrepSeat, positions: Cell[], seq: number): Out[] {
    const map = this.mapId ? this.content.maps.get(this.mapId) : undefined;
    if (!map || !seat.army)
      return [reject(seat.side, seq, "FASE_INCORRECTA", "sin mapa o sin ejército")];
    const v = validateDeployment(this.catalog, map, seat.side, seat.army.units.length, positions);
    if (!v.ok) {
      const errors: RejectionDetail[] = v.errors.map((e) => ({
        code: e.reason,
        message: e.message,
        ...(e.index === undefined ? {} : { index: e.index }),
        ...(e.cell === undefined ? {} : { cell: [e.cell[0], e.cell[1]] as Cell }),
      }));
      return [
        reject(
          seat.side,
          seq,
          "DESPLIEGUE_INVALIDO",
          v.errors.map((e) => `${e.reason}: ${e.message}`).join("; "),
          errors,
        ),
      ];
    }
    seat.positions = positions.map(([x, y]) => [x, y] as Cell);
    if (SIDES.every((s) => this.seats[s]?.positions)) this.enter("LISTOS");
    return this.prepAll();
  }

  private chatMessage(seat: PrepSeat, seq: number, text: string): Out[] {
    if (!this.chat.hit(seat.side, this.now())) {
      return [
        reject(
          seat.side,
          seq,
          "CHAT_DEMASIADO_RAPIDO",
          "espera unos segundos antes de escribir de nuevo",
        ),
      ];
    }
    const clean = cleanChatText(text);
    if (!clean) return [reject(seat.side, seq, "ESQUEMA", "mensaje vacío")];
    return [
      {
        to: "all",
        msg: {
          type: "chat",
          payload: {
            channel: "partida",
            from: seat.alias,
            text: clean,
            at: new Date(this.now()).toISOString(),
          },
        },
      },
    ];
  }

  /**
   * Ejército contra la instantánea de catálogo (REQ-023, DEC-036): reglas de la sala (validateArmy, compartido con el
   * cliente) y, para las unidades publicadas, integridad (límites de balance y baseCost ≥ coste mínimo). Una unidad
   * manipulada (p. ej. editada en la base de datos) se rechaza con UNIDAD_MANIPULADA.
   */
  private checkArmy(army: Army): {
    ok: boolean;
    cost: number;
    errors: readonly { code: string; message: string; index?: number }[];
  } {
    const v = validateArmy(this.catalog, army, this.rules);
    const errors: { code: string; message: string; index?: number }[] = v.ok ? [] : [...v.errors];
    army.units.forEach((u, index) => {
      const unit = this.catalog.units[u.unitId];
      if (!unit?.authorId) return; // las originales no pasan por el point-buy (DEC-038)
      for (const e of checkUnitBalance(unit, this.catalog)) {
        errors.push({
          code: "UNIDAD_MANIPULADA",
          index,
          message: `${u.unitId}: ${e.code} ${e.path}: ${e.message}`,
        });
      }
    });
    return { ok: errors.length === 0, cost: v.cost, errors };
  }

  /** LISTOS → EN_PARTIDA: crea la partida de F2 con los ejércitos y despliegues validados. */
  private startMatch(): Out[] {
    const a = this.seats.A;
    const b = this.seats.B;
    const map = this.mapId ? this.content.maps.get(this.mapId) : undefined;
    if (!a?.army || !b?.army || !a.positions || !b.positions || !map) return [];
    // REQ-023 / DEC-036: revalidación de ambos ejércitos contra la instantánea de catálogo al empezar.
    for (const seat of [a, b]) {
      const v = this.checkArmy(seat.army as Army);
      if (!v.ok) {
        const why = v.errors.map((e) => `${e.code}: ${e.message}`).join("; ");
        return this.cancel(
          seat.side,
          `el ejército de ${seat.alias} no es válido al empezar: ${why}`,
        );
      }
    }
    const armies: ArmyInput[] = [a, b].map((s) => ({
      side: s.side,
      units: (s.army as Army).units.map((u, k) => ({
        unitId: u.unitId,
        rank: u.rank,
        pos: (s.positions as Cell[])[k] as Cell,
      })),
    }));
    const match = new MatchSession({
      matchId: this.matchId,
      catalog: this.catalog,
      catalogHash: this.catalogHash, // DEC-036: la partida registra el hash de la instantánea
      map,
      armies,
      seed: this.seed,
      snapshotEvery: this.snapshotEvery,
    });
    match.join(a.alias);
    match.join(b.alias);
    for (const s of [a, b]) if (!s.connected) match.setConnected(s.side, false);
    this.match = match;
    this.enter("EN_PARTIDA");
    const out: Out[] = [...this.prepAll(), ...match.welcome("A"), ...match.welcome("B")];
    return this.afterMatch([...out, ...match.start()]);
  }

  private afterMatch(out: Out[]): Out[] {
    if (this.match?.ended && this.phase === "EN_PARTIDA") {
      this.enter("TERMINADA");
      return [...out, ...this.prepAll()];
    }
    return out;
  }

  private prepTo(side: Side): Out[] {
    const v = this.view(side);
    return v ? [{ to: side, msg: { type: "prep", payload: v } }] : [];
  }

  private prepAll(): Out[] {
    return SIDES.flatMap((s) => this.prepTo(s));
  }
}

const reject = (
  to: Side,
  seq: number | null,
  code: string,
  message: string,
  errors?: RejectionDetail[],
): Out => ({
  to,
  msg: { type: "rejected", payload: { seq, code, message, ...(errors ? { errors } : {}) } },
});
