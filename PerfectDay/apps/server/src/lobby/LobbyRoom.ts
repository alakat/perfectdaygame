// T3.2 (REQ-031, REQ-037, HU-025, HU-029): sala Colyseus "lobby", única por proceso (se crea al arrancar).
// Envía `lobby` (LobbyState: salas públicas esperando rival y jugadores conectados) al entrar y en cada cambio,
// y difunde el chat de lobby con límite de longitud (esquema) y frecuencia (CHAT_DEMASIADO_RAPIDO).
// Mensajes del cliente: canal `chat` con el sobre DEC-004 {v, matchId:"lobby", seq, type:"chat", payload:{text}}
// (también se admite el payload {text} a secas).
import { Room, ServerError, type Client } from "@colyseus/core";
import {
  EnvelopeSchema,
  LobbyPayloads,
  PROTOCOL_VERSION,
  RoomAuthOptionsSchema,
  type ChatMessage,
} from "@perfectday/protocol";
import { AUTH_ERROR, type GameIdentity, type GameTokens } from "../auth/tokens";
import { RateLimiter, cleanChatText } from "./chat";
import type { LobbyHub } from "./hub";

export const LOBBY_ROOM = "lobby";
const HISTORY = 30;

export interface LobbyRoomContext {
  readonly hub: LobbyHub;
  readonly tokens: GameTokens;
  readonly chatMax: number;
  readonly chatWindowMs: number;
  readonly log: (line: string) => void;
}

export function createLobbyRoom(ctx: LobbyRoomContext) {
  return class LobbyRoom extends Room {
    override maxClients = 1000;
    override autoDispose = false;
    override maxMessagesPerSecond = 20;
    private readonly users = new Map<string, GameIdentity>();
    private readonly limiter = new RateLimiter(ctx.chatMax, ctx.chatWindowMs);
    private readonly history: ChatMessage[] = [];
    private unsubscribe: (() => void) | null = null;
    private pending = false;

    static override async onAuth(_token: string, options: unknown): Promise<GameIdentity> {
      const opts = RoomAuthOptionsSchema.loose().safeParse(options);
      const id = opts.success ? ctx.tokens.verify(opts.data.token) : null;
      if (!id) throw new ServerError(AUTH_ERROR.NO_AUTENTICADO, "NO_AUTENTICADO");
      return id;
    }

    override onCreate() {
      // Cambios agrupados por vuelta del bucle de eventos (varias salas pueden cambiar a la vez).
      this.unsubscribe = ctx.hub.onChange(() => {
        if (this.pending) return;
        this.pending = true;
        queueMicrotask(() => {
          this.pending = false;
          this.broadcast("lobby", ctx.hub.state());
        });
      });
      this.onMessage("*", (client, type, message) => this.onChat(client, String(type), message));
    }

    override onJoin(client: Client, _options: unknown, auth?: GameIdentity) {
      const id = (auth ?? client.auth) as GameIdentity | undefined;
      if (!id) throw new ServerError(AUTH_ERROR.NO_AUTENTICADO, "NO_AUTENTICADO");
      this.users.set(client.sessionId, id);
      ctx.hub.enterLobby(id.userId, id.alias);
      client.send("lobby", ctx.hub.state());
      for (const m of this.history) client.send("chat", m);
    }

    override onLeave(client: Client) {
      const id = this.users.get(client.sessionId);
      this.users.delete(client.sessionId);
      if (id) ctx.hub.leaveLobby(id.userId);
    }

    override onDispose() {
      this.unsubscribe?.();
    }

    private onChat(client: Client, type: string, message: unknown) {
      const id = this.users.get(client.sessionId);
      if (!id) return;
      let seq: number | null = null;
      const reject = (code: string, msg: string) =>
        client.send("rejected", { seq, code, message: msg });
      let payload: unknown = message;
      if (typeof message === "object" && message !== null && "v" in message) {
        const env = EnvelopeSchema.safeParse(message);
        if (!env.success) {
          const v = (message as { v?: unknown }).v;
          return reject(v === PROTOCOL_VERSION ? "ESQUEMA" : "VERSION", "sobre inválido");
        }
        seq = env.data.seq;
        if (env.data.type !== type)
          return reject("ESQUEMA", `canal ${type} ≠ tipo ${env.data.type}`);
        payload = env.data.payload;
      }
      if (type !== "chat") return reject("ESQUEMA", `tipo desconocido: ${type}`);
      const p = LobbyPayloads.chat.safeParse(payload);
      if (!p.success) return reject("ESQUEMA", p.error.issues.map((i) => i.message).join("; "));
      if (!this.limiter.hit(id.userId, Date.now())) {
        return reject("CHAT_DEMASIADO_RAPIDO", "espera unos segundos antes de escribir de nuevo");
      }
      const text = cleanChatText(p.data.text);
      if (!text) return reject("ESQUEMA", "mensaje vacío");
      const msg: ChatMessage = {
        channel: "lobby",
        from: id.alias,
        text,
        at: new Date().toISOString(),
      };
      this.history.push(msg);
      if (this.history.length > HISTORY) this.history.shift();
      this.broadcast("chat", msg);
    }
  };
}
