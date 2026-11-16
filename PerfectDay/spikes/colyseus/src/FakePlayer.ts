// T2.0 (ESP-005): cliente falso Node que juega con la IA (chooseIntent) contra el servidor Colyseus.
// Reconstruye el estado SOLO a partir de eventos de dominio (y la instantánea al reconectar).
import { Client, type Room } from "@colyseus/sdk";
import { chooseIntent } from "@perfectday/ai";
import { stableHash, type Catalog, type Side } from "@perfectday/content";
import {
  applyAll,
  replay,
  type DomainEvent,
  type Intent,
  type MatchState,
} from "@perfectday/rules-core";
import { now } from "./shared";

export interface Rejection {
  seq: number;
  code: string;
  message?: string;
}

export type ReconnectMode = "token-cliente-nuevo" | "automatica-sdk";

export class FakePlayer {
  room!: Room;
  side: Side | null = null;
  matchId = "";
  /** Base de la instantánea (si la hubo) + eventos posteriores. */
  private base: MatchState | null = null;
  private baseIndex = 0;
  /** Eventos recibidos con su índice global. */
  private tail: DomainEvent[] = [];
  state: MatchState | null = null;
  seq = 0;
  readonly rejections: Rejection[] = [];
  readonly acks: { seq: number; duplicate?: boolean }[] = [];
  readonly chat: unknown[] = [];
  readonly trace: string[] = [];
  ended: { winner: Side | null; stateHash: string; eventCount: number } | null = null;
  snapshotsReceived = 0;
  gapsDetected = 0;
  bytesIn = 0;
  autoplay = true;
  /** Se llama con cada estado nuevo; si devuelve true, el jugador no juega (p. ej. para provocar una caída). */
  hook: ((p: FakePlayer) => boolean) | null = null;
  private waiters: { pred: () => boolean; resolve: () => void }[] = [];

  constructor(
    readonly name: string,
    readonly url: string,
    readonly catalog: Catalog,
    readonly thinkMs = 0,
  ) {}

  log(msg: string) {
    const line = `[${now()}] ${this.name}${this.side ? `(${this.side})` : ""}: ${msg}`;
    this.trace.push(line);
    console.log(line);
  }

  get nextIndex() {
    return this.baseIndex + this.tail.length;
  }

  async join(options: Record<string, unknown>, roomId?: string) {
    const c = new Client(this.url);
    this.room = roomId ? await c.joinById(roomId, options) : await c.create("match", options);
    this.bind();
    this.log(`unido a la sala ${this.room.roomId} (sesión ${this.room.sessionId})`);
  }

  private bind() {
    const r = this.room;
    r.onMessage("welcome", (m: { side: Side; matchId: string }) => {
      this.side = m.side;
      this.matchId = m.matchId;
      this.log(`bienvenida: bando ${m.side}`);
    });
    r.onMessage("events", (m: { from: number; events: DomainEvent[] }) => this.onEvents(m));
    r.onMessage("snapshot", (m: { index: number; state: MatchState }) => {
      this.snapshotsReceived++;
      this.base = m.state;
      this.baseIndex = m.index;
      this.tail = [];
      this.state = m.state;
      this.log(`instantánea recibida en el índice ${m.index}`);
    });
    r.onMessage("rejected", (m: Rejection) => {
      this.rejections.push(m);
      this.log(`RECHAZADA seq=${m.seq} ${m.code}${m.message ? ` (${m.message})` : ""}`);
      this.notify();
    });
    r.onMessage("ack", (m: { seq: number; duplicate?: boolean }) => {
      this.acks.push(m);
      if (m.duplicate) this.log(`ack duplicado seq=${m.seq}`);
      this.notify();
    });
    r.onMessage("ended", (m: FakePlayer["ended"]) => {
      this.ended = m;
      this.log(`FIN: gana ${m?.winner} (${m?.eventCount} eventos)`);
      this.notify();
    });
    r.onMessage("chat", (m: unknown) => {
      this.chat.push(m);
      this.notify();
    });
    r.onMessage("peer", (m: unknown) => this.log(`rival: ${JSON.stringify(m)}`));
    r.onMessage("seat", (m: unknown) => this.log(`asiento restaurado ${JSON.stringify(m)}`));
    r.onMessage("log", () => undefined);
    r.onError((code, message) => this.log(`error ${code} ${message ?? ""}`));
    r.onLeave((code) => this.log(`onLeave código ${code}`));
    r.onDrop((code) => this.log(`onDrop código ${code}`));
    r.onReconnect(() => {
      this.log(`reconexión automática del SDK; pido eventos desde ${this.nextIndex}`);
      this.room.send("resync", { lastIndex: this.nextIndex - 1 });
    });
  }

  private onEvents(m: { from: number; events: DomainEvent[] }) {
    this.bytesIn += JSON.stringify(m).length;
    if (m.from > this.nextIndex) {
      this.gapsDetected++;
      this.log(`hueco: esperaba ${this.nextIndex}, llega ${m.from}; pido resync`);
      this.room.send("resync", { lastIndex: this.nextIndex - 1 });
      return;
    }
    const fresh = m.events.slice(this.nextIndex - m.from);
    if (fresh.length === 0) return;
    this.tail.push(...fresh);
    this.state = this.state
      ? applyAll(this.state, fresh)
      : applyAll(this.base ?? replay([]), this.tail);
    this.notify();
    this.maybePlay();
  }

  private maybePlay() {
    const s = this.state;
    if (!this.autoplay || !s || s.status !== "playing" || !s.active) return;
    if (this.hook?.(this)) return;
    const unit = s.units[s.active.unitId];
    if (unit?.side !== this.side) return;
    const intent = chooseIntent(s, this.catalog);
    const send = () => this.sendIntent(intent);
    if (this.thinkMs > 0) setTimeout(send, this.thinkMs);
    else send();
  }

  sendIntent(intent: Intent | unknown, seq = ++this.seq) {
    this.room.send("intent", { v: 1, matchId: this.matchId, seq, type: "intent", payload: intent });
    return seq;
  }

  sendRaw(type: string, payload: unknown) {
    this.room.send(type, payload);
  }

  /** Caída sin consentimiento + vuelta con un Client NUEVO y el token (simula recargar la pestaña). */
  async dropAndReturnWithToken(pauseMs: number, lostLocalState = true) {
    const token = this.room.reconnectionToken;
    this.room.reconnection.enabled = false;
    this.log(`CAÍDA provocada en el índice ${this.nextIndex}`);
    await this.room.leave(false);
    await sleep(pauseMs);
    if (lostLocalState) {
      // Recarga de pestaña: el cliente pierde su copia y la reconstruye con instantánea + eventos.
      this.base = null;
      this.baseIndex = 0;
      this.tail = [];
      this.state = null;
    }
    const c = new Client(this.url);
    this.room = await c.reconnect(token);
    this.bind();
    this.log(`reconectado con token tras ${pauseMs} ms; pido resync desde ${this.nextIndex}`);
    this.room.send("resync", { lastIndex: this.nextIndex - 1 });
  }

  /** Caída sin consentimiento dejando que el SDK reconecte solo. */
  async dropWithSdkAutoReconnect() {
    this.room.reconnection.minUptime = 0;
    this.log(`CAÍDA provocada (reconexión automática SDK) en el índice ${this.nextIndex}`);
    // leave(false): cierre sin consentimiento → el servidor lo trata como caída (onDrop).
    await this.room.leave(false);
  }

  get myTurn() {
    const s = this.state;
    return !!s?.active && s.units[s.active.unitId]?.side === this.side;
  }

  resume() {
    this.maybePlay();
  }

  async fetchLog(): Promise<{
    events: DomainEvent[];
    stateHash: string;
    replayHash: string;
    accepted: number;
  }> {
    return new Promise((resolve) => {
      const off = this.room.onMessage("log", (m: never) => {
        off();
        resolve(m);
      });
      this.room.send("log", {});
    });
  }

  localStateHash() {
    return this.state ? stableHash(this.state) : null;
  }

  private notify() {
    this.waiters = this.waiters.filter((w) => {
      if (w.pred()) {
        w.resolve();
        return false;
      }
      return true;
    });
  }

  waitFor(pred: () => boolean, timeoutMs = 20_000, what = "condición"): Promise<void> {
    if (pred()) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const t = setTimeout(
        () => reject(new Error(`${this.name}: timeout esperando ${what}`)),
        timeoutMs,
      );
      this.waiters.push({
        pred,
        resolve: () => {
          clearTimeout(t);
          resolve();
        },
      });
    });
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
