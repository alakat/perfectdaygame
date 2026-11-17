/**
 * Implementación Colyseus de LobbyConnection y PrepConnection (T3.4) contra el contrato de lobby.ts:
 *  - sala "lobby": joinOrCreate("lobby", {token}); mensajes `lobby`, `chat`, `rejected`.
 *  - sala "match": create("match", {token, ...MatchRoomConfig}) o joinById(código, {token}); mensajes
 *    `prep`, `chat`, `rejected` y, desde EN_PARTIDA, los de F2 que atiende RemoteConnection sobre la
 *    MISMA sala (RemoteConnection.attach). Cliente → sala: sobres DEC-004 con seq creciente.
 * Token de juego de GET /me/game-token antes de cada entrada.
 */
import { Client } from "@colyseus/sdk";
import type { Catalog } from "@perfectday/content";
import {
  ChatMessageSchema,
  F3_ERRORS,
  LobbyPayloads,
  LobbyStateSchema,
  PROTOCOL_VERSION,
  PrepPayloads,
  PrepStateSchema,
  ServerMessageSchema,
  type ChatMessage,
  type LobbyState,
  type MatchRoomConfig,
  type PrepState,
} from "@perfectday/protocol";
import type { AccountApi } from "./api";
import type { GameConnection } from "./GameConnection";
import {
  JoinError,
  type LobbyConnection,
  type LobbyUpdate,
  type OnlineBackend,
  type PrepConnection,
  type PrepMessageType,
  type PrepPayload,
  type PrepUpdate,
} from "./LobbyConnection";
import {
  RemoteConnection,
  defaultEndpoint,
  roomLike,
  saveToken,
  savedReconnectionToken,
  type RoomLike,
} from "./RemoteConnection";

/** Payload de `rejected` del servidor (mismo formato que en F2). */
function parseRejected(
  payload: unknown,
): { seq: number | null; code: string; message: string } | null {
  const r = ServerMessageSchema.safeParse({ type: "rejected", payload });
  return r.success && r.data.type === "rejected" ? r.data.payload : null;
}

/** Código legible de un error de matchmaking (el servidor lanza con el código en el mensaje). */
export function joinErrorOf(e: unknown): JoinError {
  const message = e instanceof Error ? e.message : String(e);
  const known = [...F3_ERRORS, "CODIGO_INVALIDO", "SALA_LLENA"].find((c) => message.includes(c));
  if (known) return new JoinError(known, message);
  if (/not found|no rooms found|invalid room|doesn't exist|does not exist/i.test(message))
    return new JoinError("CODIGO_INVALIDO", "no hay ninguna partida con ese código");
  if (/locked|full/i.test(message))
    return new JoinError("SALA_LLENA", "la partida ya está completa");
  return new JoinError("ERROR", message);
}

class Listeners<T> {
  private readonly set = new Set<(u: T) => void>();
  add(l: (u: T) => void): () => void {
    this.set.add(l);
    return () => this.set.delete(l);
  }
  emit(u: T): void {
    for (const l of [...this.set]) l(u);
  }
}

// ── Sala de partida ─────────────────────────────────────────────────────────────────────────────

export class ColyseusPrepConnection implements PrepConnection {
  readonly code: string;
  private state: PrepState | null = null;
  private readonly chat: ChatMessage[] = [];
  private readonly listeners = new Listeners<PrepUpdate>();
  /** seq de nuestros mensajes de preparación → tipo (para atribuir los rechazos). */
  private readonly mine = new Map<number, PrepMessageType>();
  private readonly game: RemoteConnection;
  private gameReady = false;
  private left = false;

  constructor(
    catalog: Catalog | (() => Catalog),
    private readonly room: RoomLike,
  ) {
    this.code = room.roomId;
    // Primero la conexión de partida: así no se pierde ningún mensaje de F2 (welcome, events…).
    this.game = RemoteConnection.attach(catalog, room);
    room.onMessage("prep", (p) => {
      const r = PrepStateSchema.safeParse(p);
      if (!r.success) return; // DEC-004: nada fuera de esquema
      this.state = r.data;
      if (r.data.phase === "TERMINADA" || r.data.cancelled) saveToken(null);
      this.listeners.emit({ kind: "prep", state: r.data });
    });
    room.onMessage("chat", (p) => {
      const r = ChatMessageSchema.safeParse(p);
      if (!r.success) return;
      this.chat.push(r.data);
      this.listeners.emit({ kind: "chat", message: r.data });
    });
    room.onMessage("rejected", (p) => {
      const r = parseRejected(p);
      if (!r) return;
      const type = r.seq === null ? null : this.mine.get(r.seq);
      // Los rechazos de intenciones los atiende RemoteConnection; aquí solo los de preparación.
      if (type === undefined) return;
      this.listeners.emit({
        kind: "rejected",
        rejection: { code: r.code, message: r.message, seq: r.seq, type },
      });
    });
    room.onDrop(() => this.listeners.emit({ kind: "connection", connected: false }));
    room.onReconnect(() => this.listeners.emit({ kind: "connection", connected: true }));
    void this.game.ready.then(() => {
      this.gameReady = true;
      this.listeners.emit({ kind: "game" });
    });
  }

  getState(): PrepState | null {
    return this.state;
  }

  getChat(): readonly ChatMessage[] {
    return this.chat;
  }

  subscribe(listener: (u: PrepUpdate) => void): () => void {
    return this.listeners.add(listener);
  }

  send<K extends PrepMessageType>(type: K, payload: PrepPayload<K>): number | null {
    const r = PrepPayloads[type].safeParse(payload);
    if (!r.success) {
      this.listeners.emit({
        kind: "rejected",
        rejection: {
          code: "ESQUEMA",
          message: r.error.issues.map((i) => i.message).join("; "),
          seq: null,
          type,
        },
      });
      return null;
    }
    const seq = this.game.post(type, r.data);
    this.mine.set(seq, type);
    return seq;
  }

  getGame(): GameConnection | null {
    return this.gameReady ? this.game : null;
  }

  leave(): void {
    if (this.left) return;
    this.left = true;
    saveToken(null);
    void this.room.leave(true);
  }
}

// ── Sala de lobby ───────────────────────────────────────────────────────────────────────────────

export class ColyseusLobbyConnection implements LobbyConnection {
  private state: LobbyState | null = null;
  private readonly chat: ChatMessage[] = [];
  private readonly listeners = new Listeners<LobbyUpdate>();
  private seq = 0;
  private readonly mine = new Set<number>();

  constructor(
    private readonly room: RoomLike,
    private readonly openMatch: (
      how: { kind: "create"; config: MatchRoomConfig } | { kind: "join"; code: string },
    ) => Promise<PrepConnection>,
  ) {
    room.onMessage("lobby", (p) => {
      const r = LobbyStateSchema.safeParse(p);
      if (!r.success) return;
      this.state = r.data;
      this.listeners.emit({ kind: "lobby", state: r.data });
    });
    room.onMessage("chat", (p) => {
      const r = ChatMessageSchema.safeParse(p);
      if (!r.success) return;
      this.chat.push(r.data);
      this.listeners.emit({ kind: "chat", message: r.data });
    });
    room.onMessage("rejected", (p) => {
      const r = parseRejected(p);
      if (!r) return;
      this.listeners.emit({
        kind: "rejected",
        rejection: { ...r, type: r.seq !== null && this.mine.has(r.seq) ? "chat" : null },
      });
    });
    room.onDrop(() => this.listeners.emit({ kind: "connection", connected: false }));
    room.onReconnect(() => this.listeners.emit({ kind: "connection", connected: true }));
  }

  getState(): LobbyState | null {
    return this.state;
  }

  getChat(): readonly ChatMessage[] {
    return this.chat;
  }

  subscribe(listener: (u: LobbyUpdate) => void): () => void {
    return this.listeners.add(listener);
  }

  sendChat(text: string): void {
    const r = LobbyPayloads.chat.safeParse({ text });
    if (!r.success) {
      this.listeners.emit({
        kind: "rejected",
        rejection: {
          code: "ESQUEMA",
          message: "el mensaje debe tener de 1 a 200 caracteres",
          seq: null,
          type: "chat",
        },
      });
      return;
    }
    const seq = ++this.seq;
    this.mine.add(seq);
    this.room.send("chat", {
      v: PROTOCOL_VERSION,
      matchId: this.room.roomId,
      seq,
      type: "chat",
      payload: r.data,
    });
  }

  createMatch(config: MatchRoomConfig): Promise<PrepConnection> {
    return this.openMatch({ kind: "create", config });
  }

  joinMatch(code: string): Promise<PrepConnection> {
    return this.openMatch({ kind: "join", code: code.trim() });
  }

  close(): void {
    void this.room.leave(true);
  }
}

// ── Backend completo ────────────────────────────────────────────────────────────────────────────

export class ColyseusBackend implements OnlineBackend {
  private readonly client: Client;

  constructor(
    readonly api: AccountApi,
    /** F4: catálogo vigente del proveedor de catálogo (se lee al empezar la partida). */
    private readonly catalog: Catalog | (() => Catalog),
    endpoint = defaultEndpoint(),
  ) {
    this.client = new Client(endpoint);
  }

  private async token(): Promise<string> {
    return (await this.api.gameToken()).token;
  }

  async openLobby(): Promise<LobbyConnection> {
    const token = await this.token();
    let room;
    try {
      room = await this.client.joinOrCreate("lobby", { token });
    } catch (e) {
      throw joinErrorOf(e);
    }
    return new ColyseusLobbyConnection(roomLike(room), (how) => this.openMatch(how));
  }

  private async openMatch(
    how: { kind: "create"; config: MatchRoomConfig } | { kind: "join"; code: string },
  ): Promise<PrepConnection> {
    if (how.kind === "join" && how.code.length === 0)
      throw new JoinError("CODIGO_INVALIDO", "escribe el código de la partida");
    const token = await this.token();
    let room;
    try {
      room =
        how.kind === "create"
          ? await this.client.create("match", { token, ...how.config })
          : await this.client.joinById(how.code, { token });
    } catch (e) {
      throw joinErrorOf(e);
    }
    saveToken(room.reconnectionToken);
    return new ColyseusPrepConnection(this.catalog, roomLike(room));
  }

  /**
   * Vuelve a la sala tras recargar. Una sola reconexión por token aunque React StrictMode monte el efecto
   * dos veces: el token de reconexión es de un solo uso y el segundo intento fallaría con 4003.
   */
  resume(): Promise<PrepConnection | null> {
    const saved = savedReconnectionToken();
    if (!saved) return Promise.resolve(null);
    let p = resumeInFlight.get(saved);
    if (!p) {
      p = this.doResume();
      resumeInFlight.set(saved, p);
    }
    return p;
  }

  private async doResume(): Promise<PrepConnection | null> {
    const saved = savedReconnectionToken();
    if (!saved) return null;
    try {
      const room = await this.client.reconnect(saved);
      saveToken(room.reconnectionToken);
      return new ColyseusPrepConnection(this.catalog, roomLike(room));
    } catch {
      saveToken(null);
      return null;
    }
  }
}

const resumeInFlight = new Map<string, Promise<PrepConnection | null>>();
