// Cliente falso de protocolo (@colyseus/sdk en Node), heredero de spikes/colyseus/src/FakePlayer.ts (ESP-005 §6).
// Reconstruye el estado SOLO con eventos (y la instantánea al volver), como hará RemoteConnection en el cliente.
// Con autoplay elige sus intenciones con la IA (DEC-003: la IA es un cliente más).
// F3: entra con el proveedor de identidad falso (cookie + token de juego) y recorre la preparación (mensajes `prep`).
import { Client, type Room } from "@colyseus/sdk";
import { chooseIntent } from "@perfectday/ai";
import { stableHash, type Catalog, type Side } from "@perfectday/content";
import {
  PROTOCOL_VERSION,
  applyMatchEvents,
  publicView,
  type Army,
  type ChatMessage,
  type MatchEvent,
  type PrepPhase,
  type PrepState,
  type ServerMessage,
} from "@perfectday/protocol";
import { emptyState, type MatchState } from "@perfectday/rules-core";
import { fakeLogin } from "./http";

type Payload<T extends ServerMessage["type"]> = Extract<ServerMessage, { type: T }>["payload"];
const SERVER_TYPES = [
  "welcome",
  "snapshot",
  "events",
  "accepted",
  "rejected",
  "presence",
  "ended",
  "prep",
  "chat",
] as const;

export class FakePlayer {
  room!: Room;
  side: Side | null = null;
  matchId = "";
  /** Contador de seq del sobre: estrictamente creciente; tras welcome, al menos lastSeq. */
  seq = -1;
  private base: MatchState | null = null;
  private baseIndex = 0;
  private tail: MatchEvent[] = [];
  state: MatchState | null = null;
  readonly accepted: Payload<"accepted">[] = [];
  readonly rejected: Payload<"rejected">[] = [];
  readonly presence: Payload<"presence">[] = [];
  readonly welcomes: Payload<"welcome">[] = [];
  ended: Payload<"ended"> | null = null;
  snapshots = 0;
  gaps = 0;
  /** Traza de mensajes enviados (→) y recibidos (←) para las evidencias. */
  readonly trace: string[] = [];
  autoplay = false;
  /** F3: sesión del proveedor falso y token de juego. */
  token = "";
  cookie = "";
  userId = "";
  readonly preps: PrepState[] = [];
  /** Secuencia de fases distintas recibidas (TC-152). */
  readonly phases: PrepPhase[] = [];
  readonly chats: ChatMessage[] = [];
  /** Se consulta antes de jugar; si devuelve true, el jugador no juega en ese momento. */
  hook: ((p: FakePlayer) => boolean) | null = null;
  private waiters: { pred: () => boolean; resolve: () => void }[] = [];

  constructor(
    readonly name: string,
    readonly url: string,
    readonly catalog: Catalog,
  ) {}

  log(line: string) {
    this.trace.push(
      `[${new Date().toISOString()}] ${this.name}${this.side ? `(${this.side})` : ""} ${line}`,
    );
  }

  get nextIndex(): number {
    return this.baseIndex + this.tail.length;
  }

  /** Inicio de sesión con el proveedor falso (DEC-017: solo en tests). */
  async login(): Promise<this> {
    const s = await fakeLogin(this.url, this.name, this.trace);
    this.token = s.token;
    this.cookie = s.cookie;
    this.userId = s.userId;
    return this;
  }

  get prep(): PrepState | undefined {
    return this.preps.at(-1);
  }

  /** Crea una sala `match` (pública por defecto) con su token. */
  async create(options: Record<string, unknown> = {}) {
    this.room = await new Client(this.url).create("match", {
      token: this.token,
      visibility: "publica",
      ...options,
    });
    this.bind();
  }

  async joinById(roomId: string, options: Record<string, unknown> = {}) {
    this.room = await new Client(this.url).joinById(roomId, { token: this.token, ...options });
    this.bind();
  }

  // ── Preparación (REQ-032) ──────────────────────────────────────────────
  accept = () => this.send("accept", {});
  decline = () => this.send("decline", {});
  cancel = () => this.send("cancel", {});
  submitArmy = (army: Army) => this.send("submitArmy", { army });
  chooseMap = (mapId: string) => this.send("chooseMap", { mapId });
  submitDeployment = (positions: readonly (readonly [number, number])[]) =>
    this.send("submitDeployment", { positions });
  autoDeploy = () => this.send("autoDeploy", {});
  ready = () => this.send("ready", {});
  chat = (text: string) => this.send("chat", { text });

  waitPhase(phase: PrepPhase, timeoutMs = 10_000): Promise<void> {
    return this.waitFor(() => this.prep?.phase === phase, `fase ${phase}`, timeoutMs);
  }

  private bind() {
    const r = this.room;
    for (const type of SERVER_TYPES) {
      r.onMessage(type, (payload: unknown) => {
        this.log(`← ${type} ${short(payload)}`);
        this.onServer({ type, payload } as ServerMessage);
      });
    }
    r.onDrop((code) => this.log(`· onDrop ${code}`));
    r.onReconnect(() => this.log("· reconexión automática del SDK"));
    r.onLeave((code) => {
      this.log(`· onLeave ${code}`);
      this.notify();
    });
    r.onError((code, msg) => this.log(`· error ${code} ${msg ?? ""}`));
  }

  private onServer(
    m:
      ServerMessage | { type: "prep"; payload: PrepState } | { type: "chat"; payload: ChatMessage },
  ) {
    switch (m.type) {
      case "prep":
        this.preps.push(m.payload);
        this.matchId = m.payload.code;
        this.side = m.payload.me.side;
        if (this.phases.at(-1) !== m.payload.phase) this.phases.push(m.payload.phase);
        break;
      case "chat":
        this.chats.push(m.payload);
        break;
      case "welcome":
        this.welcomes.push(m.payload);
        this.side = m.payload.side;
        this.matchId = m.payload.matchId ?? this.matchId;
        this.seq = Math.max(this.seq, m.payload.lastSeq ?? -1);
        // Tras entrar o volver: pedir lo que falte desde el índice local.
        this.send("resync", { fromSeq: this.nextIndex });
        break;
      case "snapshot":
        this.snapshots++;
        this.base = m.payload.state as MatchState;
        this.baseIndex = m.payload.lastEventSeq + 1;
        this.tail = [];
        this.state = this.base;
        break;
      case "events": {
        const { fromSeq, events } = m.payload as { fromSeq: number; events: MatchEvent[] };
        if (fromSeq > this.nextIndex) {
          this.gaps++;
          this.send("resync", { fromSeq: this.nextIndex });
          return;
        }
        const fresh = events.slice(this.nextIndex - fromSeq);
        if (fresh.length === 0) return;
        this.tail.push(...fresh);
        this.state = applyMatchEvents(this.state ?? this.base ?? emptyState(), fresh);
        break;
      }
      case "accepted":
        this.accepted.push(m.payload);
        break;
      case "rejected":
        this.rejected.push(m.payload);
        break;
      case "presence":
        this.presence.push(m.payload);
        break;
      case "ended":
        this.ended = m.payload;
        break;
    }
    this.notify();
    if (m.type === "events" || m.type === "snapshot") this.maybePlay();
  }

  /** Envía un sobre DEC-004 por el canal de su `type`. */
  send(type: string, payload: unknown, seq = ++this.seq, extra: Record<string, unknown> = {}) {
    const env = { v: PROTOCOL_VERSION, matchId: this.matchId, seq, type, payload, ...extra };
    this.log(`→ ${type} ${short(env)}`);
    this.room.send(type, env);
    return seq;
  }

  sendIntent(intent: unknown, seq?: number) {
    return this.send("intent", { intent }, seq);
  }

  get myTurn(): boolean {
    const s = this.state;
    return !!s?.active && s.status === "playing" && s.units[s.active.unitId]?.side === this.side;
  }

  private maybePlay() {
    if (!this.autoplay || !this.state) return;
    if (this.hook?.(this)) return;
    if (!this.myTurn) return;
    // Evita reenviar mientras la intención anterior no ha producido eventos.
    const at = this.nextIndex;
    if (this.playedAt === at) return;
    this.playedAt = at;
    this.sendIntent(chooseIntent(this.state, this.catalog));
  }
  private playedAt = -1;

  resume() {
    this.maybePlay();
  }

  stateHash(): string | null {
    return this.state ? stableHash(publicView(this.state)) : null; // DEC-008
  }

  /** Caída sin consentimiento y vuelta con un cliente NUEVO y el token (recarga de pestaña: pierde su copia). */
  async dropAndReturnWithToken(pauseMs: number) {
    const token = this.room.reconnectionToken;
    this.room.reconnection.enabled = false;
    this.log(`· CAÍDA provocada en el índice ${this.nextIndex}`);
    await this.room.leave(false);
    await sleep(pauseMs);
    this.base = null;
    this.baseIndex = 0;
    this.tail = [];
    this.state = null;
    this.seq = -1;
    this.playedAt = -1;
    this.room = await new Client(this.url).reconnect(token);
    this.bind();
    this.log("· reconectado con token (estado local perdido)");
  }

  /** Caída sin consentimiento sin volver (para la ventana caducada). Devuelve el token. */
  async dropForever(): Promise<string> {
    const token = this.room.reconnectionToken;
    this.room.reconnection.enabled = false;
    this.log(`· CAÍDA definitiva en el índice ${this.nextIndex}`);
    await this.room.leave(false);
    return token;
  }

  /** Caída sin consentimiento dejando que el SDK reconecte solo (conserva su copia local). */
  async dropWithSdkAutoReconnect() {
    this.room.reconnection.minUptime = 0;
    this.log(`· CAÍDA (reconexión automática) en el índice ${this.nextIndex}`);
    await this.room.leave(false);
  }

  private notify() {
    this.waiters = this.waiters.filter((w) => {
      if (!w.pred()) return true;
      w.resolve();
      return false;
    });
  }

  waitFor(pred: () => boolean, what: string, timeoutMs = 10_000): Promise<void> {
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

function short(v: unknown): string {
  const s = JSON.stringify(v) ?? "";
  return s.length > 300 ? `${s.slice(0, 300)}…(${s.length} B)` : s;
}
