/**
 * Conexión con el servidor autoritativo (T2.2, DEC-003, DEC-029). Implementa GameConnection, así la UI
 * es la misma que en práctica. Secuencia: entrar → welcome → resync{fromSeq: eventos locales} →
 * snapshot/events. Las intenciones viajan en sobres DEC-004 con seq creciente; el veredicto llega en
 * accepted/rejected. La semilla nunca llega al cliente (DEC-008): el estado local solo replica eventos.
 */
import { Client, type Room } from "@colyseus/sdk";
import type { Catalog, Side } from "@perfectday/content";
import {
  PROTOCOL_VERSION,
  ServerMessageSchema,
  applyMatchEvents,
  type MatchEvent,
  type ServerMessage,
} from "@perfectday/protocol";
import { emptyState, type DomainEvent, type Intent, type MatchState } from "@perfectday/rules-core";
import type { ConnectionListener, GameConnection, IntentResult } from "./GameConnection";

/**
 * Lo que la conexión necesita de una sala Colyseus. Permite reutilizar la sala ya abierta por la
 * preparación de F3 (attach) y probar sin red.
 */
export interface RoomLike {
  readonly roomId: string;
  readonly reconnectionToken?: string;
  send(type: string, payload: unknown): void;
  onMessage(type: string, cb: (payload: unknown) => void): () => void;
  onDrop(cb: () => void): void;
  onReconnect(cb: () => void): void;
  onLeave(cb: (code?: number) => void): void;
  leave(consented?: boolean): Promise<unknown>;
}

/** Adaptador explícito de una sala del SDK de Colyseus a RoomLike. */
export function roomLike(room: Room): RoomLike {
  return {
    get roomId() {
      return room.roomId;
    },
    get reconnectionToken() {
      return room.reconnectionToken;
    },
    send: (type, payload) => room.send(type, payload),
    onMessage: (type, cb) => room.onMessage(type, cb),
    onDrop: (cb) => void room.onDrop(cb),
    onReconnect: (cb) => void room.onReconnect(cb),
    onLeave: (cb) => void room.onLeave(cb),
    leave: (consented) => room.leave(consented),
  };
}

export interface PresenceInfo {
  readonly side: Side;
  readonly connected: boolean;
  readonly playerName?: string;
}

export type RemoteJoin =
  | { readonly kind: "create"; readonly playerName: string }
  | { readonly kind: "join"; readonly playerName: string; readonly roomId: string }
  | { readonly kind: "reconnect"; readonly token: string };

const TOKEN_KEY = "perfectday.reconnectionToken";

/** Token de reconexión guardado (sobrevive a recargar la pestaña). */
export function savedReconnectionToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* sin almacenamiento: solo se pierde la reconexión tras recargar */
  }
}

export function defaultEndpoint(): string {
  return `${window.location.protocol}//${window.location.host}/api`;
}

export class RemoteConnection implements GameConnection {
  readonly controlledSides: Side[] = [];
  side: Side | null = null;
  matchId = "";
  playerName = "";
  readonly presence = new Map<Side, PresenceInfo>();
  connected = true;

  /** Eventos aplicados desde el último estado completo (registro de combate tras volver). */
  private applied: DomainEvent[] = [];
  private state: MatchState | null = null;
  private baseIndex = 0;
  private count = 0;
  private seq = 0;
  private readonly pending = new Map<
    number,
    { intent: Intent; resolve: (r: IntentResult) => void }
  >();
  private readonly listeners = new Set<ConnectionListener>();
  private readonly metaListeners = new Set<() => void>();
  private readyResolve: (() => void) | null = null;
  /** Se resuelve con el primer estado (cuando la partida ha empezado). */
  readonly ready: Promise<void>;

  readonly roomId: string;

  /** Catálogo de la partida: fijo o, en F4, el del proveedor de catálogo (instantánea de catálogo). */
  private readonly catalogSource: () => Catalog;

  get catalog(): Catalog {
    return this.catalogSource();
  }

  private constructor(
    catalog: Catalog | (() => Catalog),
    private readonly room: RoomLike,
    /** La sala es de otro (la preparación de F3): close() no la abandona. */
    private readonly ownsRoom: boolean,
  ) {
    this.catalogSource = typeof catalog === "function" ? catalog : () => catalog;
    this.roomId = room.roomId;
    // La sala usa su id como matchId (DEC-031); así los sobres son válidos antes del welcome.
    this.matchId = room.roomId;
    this.ready = new Promise((r) => (this.readyResolve = r));
    for (const type of [
      "welcome",
      "snapshot",
      "events",
      "accepted",
      "rejected",
      "presence",
      "ended",
    ]) {
      room.onMessage(type, (payload: unknown) => this.onServer({ type, payload }));
    }
    room.onDrop(() => {
      this.connected = false;
      this.emitMeta();
    });
    room.onReconnect(() => {
      this.connected = true;
      this.emitMeta();
    });
    room.onLeave(() => {
      this.connected = false;
      this.emitMeta();
    });
  }

  static async connect(
    catalog: Catalog,
    how: RemoteJoin,
    endpoint = defaultEndpoint(),
  ): Promise<RemoteConnection> {
    const client = new Client(endpoint);
    const room =
      how.kind === "create"
        ? await client.create("match", { playerName: how.playerName })
        : how.kind === "join"
          ? await client.joinById(how.roomId, { playerName: how.playerName })
          : await client.reconnect(how.token);
    saveToken(room.reconnectionToken);
    return new RemoteConnection(catalog, roomLike(room), true);
  }

  /**
   * F3: reutiliza la sala `match` ya abierta para la preparación. Debe llamarse nada más entrar en la
   * sala para no perder welcome/snapshot/events; el estado llega al empezar la partida (EN_PARTIDA).
   */
  static attach(catalog: Catalog | (() => Catalog), room: RoomLike): RemoteConnection {
    return new RemoteConnection(catalog, room, false);
  }

  /** Cambios de presencia o de conexión (para avisos de la UI). */
  onMeta(listener: () => void): () => void {
    this.metaListeners.add(listener);
    return () => this.metaListeners.delete(listener);
  }

  private emitMeta() {
    for (const l of this.metaListeners) l();
  }

  getState(): MatchState {
    if (!this.state) throw new Error("la partida aún no ha empezado");
    return this.state;
  }

  history(): readonly DomainEvent[] {
    return this.applied;
  }

  hasState(): boolean {
    return this.state !== null;
  }

  subscribe(listener: ConnectionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  send(intent: Intent): Promise<IntentResult> {
    const seq = this.post("intent", { intent });
    return new Promise((resolve) => this.pending.set(seq, { intent, resolve }));
  }

  close(): void {
    if (this.ownsRoom) {
      saveToken(null);
      void this.room.leave(true);
    }
    for (const p of this.pending.values())
      p.resolve({ ok: false, reason: "CERRADA", message: "conexión cerrada" });
    this.pending.clear();
  }

  /** Envía un sobre DEC-004 con el siguiente seq (compartido por intenciones y mensajes de F3). */
  post(type: string, payload: unknown): number {
    const seq = ++this.seq;
    this.room.send(type, { v: PROTOCOL_VERSION, matchId: this.matchId, seq, type, payload });
    return seq;
  }

  private onServer(raw: { type: string; payload: unknown }) {
    const parsed = ServerMessageSchema.safeParse(raw);
    if (!parsed.success) return; // DEC-004: nada fuera de esquema entra en el estado
    const m = parsed.data as ServerMessage;
    switch (m.type) {
      case "welcome":
        this.side = m.payload.side;
        this.controlledSides.splice(0, this.controlledSides.length, m.payload.side);
        this.playerName = m.payload.playerName;
        this.matchId = m.payload.matchId ?? this.matchId;
        this.seq = Math.max(this.seq, m.payload.lastSeq ?? 0);
        this.post("resync", { fromSeq: this.count });
        this.emitMeta();
        break;
      case "snapshot":
        this.state = m.payload.state as unknown as MatchState;
        this.baseIndex = m.payload.lastEventSeq + 1;
        this.count = this.baseIndex;
        this.applied = [];
        this.emit({ kind: "snapshot", state: this.state });
        break;
      case "events": {
        const { fromSeq } = m.payload;
        const events = m.payload.events as unknown as MatchEvent[];
        if (fromSeq > this.count) {
          this.post("resync", { fromSeq: this.count });
          return;
        }
        const fresh = events.slice(this.count - fromSeq);
        if (fresh.length === 0) return;
        const first = this.state === null;
        this.state = applyMatchEvents(this.state ?? emptyState(), fresh);
        this.count += fresh.length;
        this.applied.push(...(fresh as DomainEvent[]));
        this.emit(
          first
            ? { kind: "snapshot", state: this.state }
            : { kind: "events", events: fresh as DomainEvent[], state: this.state },
        );
        break;
      }
      case "accepted":
        this.settle(m.payload.seq, { ok: true });
        break;
      case "rejected": {
        const p = m.payload.seq === null ? undefined : this.pending.get(m.payload.seq);
        if (m.payload.seq !== null)
          this.settle(m.payload.seq, {
            ok: false,
            reason: m.payload.code,
            message: m.payload.message,
          });
        if (p)
          this.emit({
            kind: "rejected",
            intent: p.intent,
            reason: m.payload.code,
            message: m.payload.message,
          });
        break;
      }
      case "presence":
        this.presence.set(m.payload.side, m.payload);
        this.emitMeta();
        break;
      case "ended":
        saveToken(null);
        this.emitMeta();
        break;
    }
  }

  private settle(seq: number, r: IntentResult) {
    const p = this.pending.get(seq);
    if (!p) return;
    this.pending.delete(seq);
    p.resolve(r);
  }

  private emit(u: Parameters<ConnectionListener>[0]) {
    if (u.kind !== "rejected" && this.readyResolve) {
      this.readyResolve();
      this.readyResolve = null;
    }
    for (const l of this.listeners) l(u);
  }
}
