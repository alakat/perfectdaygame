// T2.0 (ESP-005): sala 1v1 autoritativa con Colyseus + rules-core.
// DEC-009: la fuente de verdad es el registro de eventos en memoria; el Schema es solo proyección.
// DEC-003: el servidor valida toda intención (decide) en una cola serie por sala.
import { Room, type Client, CloseCode } from "@colyseus/core";
import { schema, t } from "@colyseus/schema";
import { mirrorArmies } from "@perfectday/ai";
import { stableHash, type Catalog, type GameMap, type Side } from "@perfectday/content";
import {
  advance,
  applyAll,
  initMatch,
  replay,
  step,
  type DomainEvent,
  type Intent,
  type MatchState,
} from "@perfectday/rules-core";
import { ARMY, ChatSchema, IntentEnvelopeSchema, ResyncSchema, loadContent, now } from "./shared";

/** Proyección mínima para la interfaz (no es historial: DEC-009). */
export const Projection = schema({
  status: t.string(),
  time: t.number(),
  activeUnitId: t.string(),
  eventCount: t.number(),
  connected: t.map("boolean"),
});
type ProjectionT = InstanceType<typeof Projection>;

interface Seat {
  side: Side;
  lastSeq: number;
  connected: boolean;
}

export class MatchRoom extends Room<{ state: ProjectionT }> {
  override maxClients = 2;
  reconnectWindowS = 10;
  snapshotEvery = 50;

  private catalog!: Catalog;
  private map!: GameMap;
  private catalogHash!: string;
  private seed = 1;
  private matchState: MatchState | null = null;
  /** Registro de eventos persistido (en memoria en el spike). */
  readonly log: DomainEvent[] = [];
  /** Intenciones aceptadas, con su emisor. */
  readonly accepted: { side: Side; seq: number; intent: Intent; at: string }[] = [];
  /** Instantáneas cada N eventos: índice del primer evento NO incluido. */
  private snapshots: { index: number; state: MatchState }[] = [];
  private seats = new Map<string, Seat>();
  private queue: Promise<void> = Promise.resolve();
  private matchId = "";
  /** Métrica del spike: tiempo de servidor por intención (validar + step + commit). */
  private stepMs: number[] = [];

  override onCreate(options: { seed?: number; reconnectWindowS?: number; snapshotEvery?: number }) {
    const content = loadContent();
    this.catalog = content.catalog;
    this.map = content.map;
    this.catalogHash = content.hash;
    this.seed = options.seed ?? 1;
    this.reconnectWindowS = options.reconnectWindowS ?? 10;
    this.snapshotEvery = options.snapshotEvery ?? 50;
    this.matchId = this.roomId;
    this.setState(new Projection());
    this.state.status = "lobby";

    this.onMessage("intent", (client, raw: unknown) => {
      // Cola serie explícita: hoy step() es síncrono, pero la persistencia real será asíncrona.
      this.queue = this.queue.then(() => this.handleIntent(client, raw));
    });
    this.onMessage("resync", (client, raw: unknown) => {
      const p = ResyncSchema.safeParse(raw);
      if (!p.success) return client.send("rejected", { seq: -1, code: "MENSAJE_INVALIDO" });
      this.sendCatchUp(client, p.data.lastIndex);
    });
    this.onMessage("log", (client) => {
      client.send("log", {
        events: this.log,
        stateHash: this.matchState ? stableHash(this.matchState) : null,
        replayHash: stableHash(replay(this.log)),
        accepted: this.accepted.length,
      });
    });
    // Validación nativa de Colyseus (Standard Schema) para observar su comportamiento ante basura.
    this.onMessage("chat", ChatSchema, (client, msg) => {
      this.broadcast("chat", { from: this.seats.get(client.sessionId)?.side, text: msg.text });
    });
    console.log(
      `[${now()}] sala ${this.roomId} creada (semilla ${this.seed}, ventana ${this.reconnectWindowS}s)`,
    );
  }

  override onJoin(client: Client) {
    const side: Side = [...this.seats.values()].some((s) => s.side === "A") ? "B" : "A";
    this.seats.set(client.sessionId, { side, lastSeq: -1, connected: true });
    this.state.connected.set(side, true);
    client.send("welcome", { side, matchId: this.matchId, catalogHash: this.catalogHash });
    console.log(`[${now()}] ${client.sessionId} entra como ${side}`);
    if (this.seats.size === 2 && !this.matchState) this.startMatch();
  }

  private startMatch() {
    const armies = mirrorArmies(this.map, ARMY);
    const init = initMatch(this.catalog, this.map, armies, this.seed);
    let state = init.state;
    const first = advance(state, this.catalog);
    state = applyAll(state, first);
    this.commit([...init.events, ...first], state);
    this.lock();
    console.log(`[${now()}] partida iniciada: ${this.log.length} eventos iniciales`);
  }

  /** Persiste, proyecta y difunde un lote de eventos ya aplicados. */
  private commit(events: readonly DomainEvent[], state: MatchState) {
    const from = this.log.length;
    this.log.push(...events);
    this.matchState = state;
    const last = this.snapshots.at(-1)?.index ?? 0;
    if (this.log.length - last >= this.snapshotEvery) {
      this.snapshots.push({ index: this.log.length, state });
    }
    this.state.status = state.status;
    this.state.time = state.time;
    this.state.activeUnitId = state.active?.unitId ?? "";
    this.state.eventCount = this.log.length;
    this.broadcast("events", { from, events });
    if (state.status === "ended") {
      this.broadcast("ended", {
        winner: state.winner,
        stateHash: stableHash(state),
        eventCount: this.log.length,
      });
      console.log(
        `[${now()}] partida terminada: gana ${state.winner} con ${this.log.length} eventos`,
      );
    }
  }

  private async handleIntent(client: Client, raw: unknown) {
    const seat = this.seats.get(client.sessionId);
    const env = IntentEnvelopeSchema.safeParse(raw);
    if (!env.success) {
      client.send("rejected", {
        seq: -1,
        code: "MENSAJE_INVALIDO",
        message: env.error.issues[0]?.message,
      });
      return;
    }
    const { seq, payload, matchId } = env.data;
    if (!seat || matchId !== this.matchId) {
      client.send("rejected", { seq, code: "PARTIDA_DESCONOCIDA" });
      return;
    }
    if (seq <= seat.lastSeq) {
      client.send("ack", { seq, lastSeq: seat.lastSeq, duplicate: true }); // idempotencia
      return;
    }
    const state = this.matchState;
    if (!state) {
      client.send("rejected", { seq, code: "PARTIDA_NO_INICIADA" });
      return;
    }
    const intent = payload as Intent;
    const unit = state.units[intent.unitId];
    if (unit && unit.side !== seat.side) {
      client.send("rejected", { seq, code: "NO_ES_TU_UNIDAD", message: intent.unitId });
      return;
    }
    const t0 = performance.now();
    const r = step(state, intent, this.catalog);
    if (!r.ok) {
      client.send("rejected", { seq, code: r.reason, message: r.message });
      return;
    }
    seat.lastSeq = seq;
    this.accepted.push({ side: seat.side, seq, intent, at: now() });
    await Promise.resolve(); // punto donde irá la escritura asíncrona en SQLite (T2.2)
    client.send("ack", { seq, lastSeq: seq });
    this.commit(r.events, r.state);
    this.stepMs.push(performance.now() - t0);
  }

  /** Reconexión (ESP-002 §5): instantánea más reciente + eventos posteriores. */
  private sendCatchUp(client: Client, lastIndex: number) {
    const snap = [...this.snapshots].reverse().find((s) => s.index <= this.log.length);
    if (snap && snap.index > lastIndex + 1) {
      client.send("snapshot", { index: snap.index, state: snap.state });
      client.send("events", { from: snap.index, events: this.log.slice(snap.index) });
    } else {
      client.send("events", { from: lastIndex + 1, events: this.log.slice(lastIndex + 1) });
    }
    const seat = this.seats.get(client.sessionId);
    client.send("seat", { side: seat?.side, lastSeq: seat?.lastSeq });
    // Los avisos difundidos durante la caída se pierden: lo terminal se re-envía (o se deriva de MatchEnded).
    const st = this.matchState;
    if (st?.status === "ended") {
      client.send("ended", {
        winner: st.winner,
        stateHash: stableHash(st),
        eventCount: this.log.length,
      });
    }
  }

  override async onDrop(client: Client, code?: number) {
    const seat = this.seats.get(client.sessionId);
    if (!seat) return;
    seat.connected = false;
    this.state.connected.set(seat.side, false);
    console.log(
      `[${now()}] ${seat.side} desconectado (código ${code}); ventana ${this.reconnectWindowS}s`,
    );
    this.broadcast("peer", { side: seat.side, connected: false }, { except: client });
    try {
      await this.allowReconnection(client, this.reconnectWindowS);
    } catch {
      console.log(`[${now()}] ${seat.side} no volvió en ${this.reconnectWindowS}s: abandono`);
    }
  }

  override onReconnect(client: Client) {
    const seat = this.seats.get(client.sessionId);
    if (!seat) return;
    seat.connected = true;
    this.state.connected.set(seat.side, true);
    console.log(`[${now()}] ${seat.side} reconectado`);
    this.broadcast("peer", { side: seat.side, connected: true }, { except: client });
  }

  override onLeave(client: Client, code?: number) {
    const seat = this.seats.get(client.sessionId);
    console.log(
      `[${now()}] ${seat?.side ?? client.sessionId} sale (código ${code}${code === CloseCode.CONSENTED ? " consentido" : ""})`,
    );
  }

  override onDispose() {
    const sorted = [...this.stepMs].sort((a, b) => a - b);
    const avg = sorted.reduce((a, b) => a + b, 0) / (sorted.length || 1);
    const p99 = sorted[Math.floor(sorted.length * 0.99)] ?? 0;
    console.log(
      `[${now()}] sala ${this.roomId} destruida; registro de ${this.log.length} eventos, ${this.accepted.length} intenciones; ` +
        `ms/intención media ${avg.toFixed(3)} p99 ${p99.toFixed(3)} máx ${(sorted.at(-1) ?? 0).toFixed(3)}`,
    );
  }
}
