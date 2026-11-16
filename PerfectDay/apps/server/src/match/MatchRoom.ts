// T2.2: sala `match` de Colyseus (DEC-029): adaptador fino de red sobre MatchSession.
// - Cola serie por sala (ESP-002 §3): cada mensaje se procesa entero antes del siguiente.
// - Validación manual con parseClientMessage + respuesta `rejected`; nunca la validación nativa de Colyseus,
//   que desconecta con 4002 (DEC-029). Por eso se registra un único manejador comodín onMessage("*").
// - Eventos por MENSAJES; el Schema es solo una proyección mínima (DEC-009).
// - Reconexión con allowReconnection; al expirar la ventana, derrota por abandono (HU-023).
import { randomInt } from "node:crypto";
import { CloseCode, Room, type Client } from "@colyseus/core";
import { schema, t } from "@colyseus/schema";
import type { Side } from "@perfectday/content";
import { MatchJoinOptionsSchema } from "@perfectday/protocol";
import type { LoadedContent } from "../content";
import { verticalSliceArmies } from "../content";
import { MatchSession, type Delivery } from "./MatchSession";
import type { RecordStore } from "./record";

/** Proyección mínima para listados/interfaz (no es historial: DEC-009). */
export const MatchProjection = schema({
  status: t.string(),
  eventCount: t.number(),
  connected: t.map("boolean"),
});
type MatchProjectionT = InstanceType<typeof MatchProjection>;

/** Contexto del servidor compartido por todas las salas `match`. */
export interface MatchRoomContext {
  readonly content: LoadedContent;
  readonly store: RecordStore;
  /** Ventana de reconexión en segundos (120 por defecto; 2 en tests). */
  readonly reconnectWindowS: number;
  readonly snapshotEvery: number;
  /** DEC-008: aceptar la opción seed al crear sala (solo desarrollo/tests). */
  readonly allowSeedOption: boolean;
  /** Partidas vivas por matchId (inspección en tests y diagnóstico). */
  readonly sessions: Map<string, MatchSession>;
  readonly log: (line: string) => void;
}

const MAX_MESSAGES_PER_SECOND = 40;

/** Crea la clase de sala ligada a un contexto (los objetos no viajan por las opciones de matchmaking). */
export function createMatchRoom(ctx: MatchRoomContext) {
  return class MatchRoom extends Room<{ state: MatchProjectionT }> {
    override maxClients = 2;
    override maxMessagesPerSecond = MAX_MESSAGES_PER_SECOND;
    session!: MatchSession; // se crea en onCreate
    private readonly sides = new Map<string, Side>();
    private queue: Promise<void> = Promise.resolve();

    override onCreate(options: unknown) {
      const opts = MatchJoinOptionsSchema.safeParse(options);
      if (!opts.success)
        throw new Error(`opciones de sala inválidas: ${opts.error.issues[0]?.message}`);
      // DEC-008: semilla aleatoria del servidor (registrada); elegirla solo en desarrollo/tests (PD_ALLOW_SEED=1).
      if (opts.data.seed !== undefined && !ctx.allowSeedOption)
        throw new Error(
          "opciones de sala inválidas: la semilla no se puede elegir en este servidor",
        );
      const seed = opts.data.seed ?? randomInt(0, 0xffffffff);
      this.session = new MatchSession({
        matchId: this.roomId,
        catalog: ctx.content.catalog,
        catalogHash: ctx.content.catalogHash,
        map: ctx.content.map,
        armies: verticalSliceArmies(ctx.content.map),
        seed,
        snapshotEvery: ctx.snapshotEvery,
      });
      ctx.sessions.set(this.roomId, this.session);
      this.setState(new MatchProjection());
      this.state.status = "esperando";
      this.state.eventCount = 0;
      // Un único manejador comodín: todo mensaje se valida a mano (DEC-029) y pasa por la cola serie.
      this.onMessage("*", (client, type, message) => {
        this.enqueue(() => this.onClientMessage(client, String(type), message));
      });
      ctx.log(
        `sala ${this.roomId} creada (semilla ${seed}${opts.data.seed === undefined ? " aleatoria" : ""}, ventana ${ctx.reconnectWindowS}s)`,
      );
    }

    override onJoin(client: Client, options: unknown) {
      const opts = MatchJoinOptionsSchema.safeParse(options);
      if (!opts.success) throw new Error(`opciones inválidas: ${opts.error.issues[0]?.message}`);
      const side = this.session.join(opts.data.playerName);
      if (!side) throw new Error("sala llena");
      this.sides.set(client.sessionId, side);
      this.state.connected.set(side, true);
      ctx.log(`${this.roomId}: ${opts.data.playerName} entra como ${side}`);
      this.deliver([...this.session.welcome(side), ...this.session.announce(side)]);
      if (this.session.full) {
        this.enqueue(() => {
          this.deliver(this.session.start());
          ctx.log(`${this.roomId}: partida iniciada con ${this.session.events.length} eventos`);
        });
      }
    }

    private onClientMessage(client: Client, type: string, message: unknown) {
      const side = this.sides.get(client.sessionId);
      if (!side) return;
      let raw: string;
      try {
        raw = typeof message === "string" ? message : JSON.stringify(message ?? null);
      } catch {
        raw = "";
      }
      // El canal de Colyseus debe coincidir con el `type` del sobre (se comprueba ANTES de procesar).
      const envType = safeType(raw);
      if (envType !== null && envType !== type) {
        const msg = `canal ${type} ≠ tipo ${envType}`;
        this.deliver([
          {
            to: side,
            msg: { type: "rejected", payload: { seq: null, code: "ESQUEMA", message: msg } },
          },
        ]);
        return;
      }
      this.deliver(this.session.handle(side, raw));
    }

    override onDrop(client: Client, code?: number) {
      const side = this.sides.get(client.sessionId);
      if (!side) return;
      this.state.connected.set(side, false);
      ctx.log(`${this.roomId}: ${side} caído (código ${code}); ventana ${ctx.reconnectWindowS}s`);
      this.deliver(this.session.setConnected(side, false));
      this.allowReconnection(client, ctx.reconnectWindowS).catch(() => {
        // La ventana expiró: derrota por abandono (si la partida estaba en juego).
        this.enqueue(() => {
          ctx.log(`${this.roomId}: ${side} no volvió en ${ctx.reconnectWindowS}s → abandono`);
          this.deliver(this.session.abandon(side));
        });
      });
    }

    override onReconnect(client: Client) {
      const side = this.sides.get(client.sessionId);
      if (!side) return;
      this.state.connected.set(side, true);
      ctx.log(`${this.roomId}: ${side} reconectado`);
      // Bienvenida de nuevo (seq y último índice); el cliente responde con resync {fromSeq}.
      this.deliver([...this.session.welcome(side), ...this.session.setConnected(side, true)]);
    }

    override onLeave(client: Client, code?: number) {
      const side = this.sides.get(client.sessionId);
      if (!side) return;
      if (code === CloseCode.CONSENTED) {
        this.sides.delete(client.sessionId);
        this.state.connected.set(side, false);
        if (!this.session.started) {
          this.session.vacate(side);
          this.state.connected.delete(side);
          ctx.log(`${this.roomId}: ${side} sale antes de empezar`);
          return;
        }
        // Salida voluntaria con la partida en juego = abandono.
        this.enqueue(() => {
          this.deliver([...this.session.setConnected(side, false), ...this.session.abandon(side)]);
        });
      }
    }

    override async onDispose() {
      ctx.sessions.delete(this.roomId);
      if (!this.session) return; // onCreate rechazó las opciones
      await this.queue;
      if (this.session.started) await ctx.store.save(this.session.record());
      ctx.log(
        `sala ${this.roomId} destruida (${this.session.events.length} eventos, ${this.session.acceptedCount} intenciones)`,
      );
    }

    /** Cola serie (ESP-002 §3). Tras cada paso que cambie el registro, volcado asíncrono a disco. */
    private enqueue(work: () => void) {
      this.queue = this.queue.then(async () => {
        const before = this.session.events.length;
        try {
          work();
        } catch (e) {
          ctx.log(`${this.roomId}: error procesando mensaje: ${String(e)}`);
        }
        if (this.session.events.length !== before) {
          this.state.status = this.session.state?.status ?? "esperando";
          this.state.eventCount = this.session.events.length;
          await ctx.store.save(this.session.record());
        }
      });
    }

    private deliver(out: readonly Delivery[]) {
      for (const d of out) {
        if (d.to === "all") {
          this.broadcast(d.msg.type, d.msg.payload);
        } else {
          for (const c of this.clients) {
            if (this.sides.get(c.sessionId) === d.to) c.send(d.msg.type, d.msg.payload);
          }
        }
      }
    }
  };
}

function safeType(raw: string): string | null {
  try {
    const v = JSON.parse(raw) as { type?: unknown } | null;
    return typeof v?.type === "string" ? v.type : null;
  } catch {
    return null;
  }
}
