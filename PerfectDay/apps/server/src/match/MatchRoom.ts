// T2.2 + F3 (DEC-029, DEC-031): sala `match` de Colyseus = adaptador fino de red sobre PrepSession (preparación,
// REQ-032) y, desde EN_PARTIDA, sobre la MatchSession de F2.
// - Entrada solo con token de juego firmado (onAuth estático, antes de crear la sala): NO_AUTENTICADO / YA_EN_PARTIDA.
// - Cola serie por sala (ESP-002 §3): cada mensaje, caída o vencimiento se procesa entero antes del siguiente.
// - Validación manual (parseClientMessage) y respuesta `rejected`; nunca la nativa de Colyseus (desconecta con 4002).
// - Eventos por MENSAJES; el Schema es solo una proyección mínima (DEC-009).
// - Reconexión con allowReconnection; al expirar la ventana: cancelación (preparación) o abandono (partida).
// - Pública = listada en el lobby mientras espera rival; privada = no listada, se entra por código (= roomId).
// - vsAi (T3.5): el asiento B lo ocupa un bot del servidor que pasa por la misma validación (DEC-003).
import { randomInt } from "node:crypto";
import { CloseCode, Room, ServerError, type Client } from "@colyseus/core";
import { schema, t } from "@colyseus/schema";
import type { Side } from "@perfectday/content";
import { MatchRoomConfigSchema, RoomAuthOptionsSchema } from "@perfectday/protocol";
import { createRng, nextFloat } from "@perfectday/rules-core";
import { z } from "zod";
import { AUTH_ERROR, type GameIdentity, type GameTokens } from "../auth/tokens";
import type { TimedPhase } from "../config";
import type { LoadedContent } from "../content";
import type { LobbyHub } from "../lobby/hub";
import { AiBot, type BotFactory, type RoomBot } from "./AiBot";
import type { MatchSession } from "./MatchSession";
import { PrepSession, type Out } from "./PrepSession";
import type { RecordStore } from "./record";
import type { RankingService } from "../ranking/RankingService";
import type { CatalogService } from "../units/CatalogService";
import type { UsageService } from "../units/UsageService";

/** Proyección mínima para listados/interfaz (no es historial: DEC-009). */
export const MatchProjection = schema({
  phase: t.string(),
  status: t.string(),
  eventCount: t.number(),
  connected: t.map("boolean"),
});
type MatchProjectionT = InstanceType<typeof MatchProjection>;

/** Contexto del servidor compartido por todas las salas `match`. */
export interface MatchRoomContext {
  readonly content: LoadedContent;
  /** F4 (DEC-036): de aquí sale la instantánea de catálogo de cada preparación. Sin él, el catálogo base. */
  readonly catalogs?: CatalogService;
  /** Ola 1 (DEC-046): clasificación Elo; se puntúa al terminar una partida entre dos personas. */
  readonly ranking?: RankingService;
  /** Ola 1 (DEC-047): usos de unidades publicadas; se anotan al empezar la partida. */
  readonly usage?: UsageService;
  readonly store: RecordStore;
  readonly tokens: GameTokens;
  readonly hub: LobbyHub;
  /** Ventana de reconexión en segundos (120 por defecto; 2 en tests). */
  readonly reconnectWindowS: number;
  readonly snapshotEvery: number;
  /** DEC-008: aceptar la opción seed al crear sala (solo desarrollo/tests). */
  readonly allowSeedOption: boolean;
  readonly prepTimeoutsMs: Readonly<Record<TimedPhase, number>>;
  readonly chatMax: number;
  readonly chatWindowMs: number;
  readonly aiDelayMs: number;
  /** Bot de la IA (sustituible en tests para simular un bot mudo o tramposo, TC-163). */
  readonly createBot?: BotFactory;
  /** Partidas vivas por matchId (inspección en tests y diagnóstico). */
  readonly sessions: Map<string, MatchSession>;
  readonly preps: Map<string, PrepSession>;
  readonly bots: Map<string, RoomBot>;
  readonly log: (line: string) => void;
}

const MAX_MESSAGES_PER_SECOND = 40;
/** Pausa antes de cerrar una sala cancelada, para que el último `prep` llegue a los clientes. */
const CLOSE_DELAY_MS = 300;

/** Opciones al crear la sala: token + MatchRoomConfig (+ seed solo con PD_ALLOW_SEED=1, DEC-008/DEC-032). */
const CreateOptionsSchema = z.strictObject({
  ...RoomAuthOptionsSchema.shape,
  ...MatchRoomConfigSchema.shape,
  seed: z.int().min(0).max(0xffffffff).optional(),
});

/** Crea la clase de sala ligada a un contexto (los objetos no viajan por las opciones de matchmaking). */
export function createMatchRoom(ctx: MatchRoomContext) {
  return class MatchRoom extends Room<{ state: MatchProjectionT }> {
    override maxClients = 2;
    override maxMessagesPerSecond = MAX_MESSAGES_PER_SECOND;
    prep!: PrepSession; // se crea en onCreate
    private readonly sides = new Map<string, Side>();
    private queue: Promise<void> = Promise.resolve();
    private timer: ReturnType<typeof setTimeout> | null = null;
    private timerAt: number | null = null;
    private bot: RoomBot | null = null;
    private botSide: Side | null = null;
    private closing = false;
    private savedEvents = 0;
    private usesRecorded = false;
    private rated = false;

    /** REQ-038: token de juego obligatorio; REQ-031: un usuario no está en dos partidas activas. */
    static override async onAuth(_token: string, options: unknown): Promise<GameIdentity> {
      const opts = RoomAuthOptionsSchema.loose().safeParse(options);
      const id = opts.success ? ctx.tokens.verify(opts.data.token) : null;
      if (!id) throw new ServerError(AUTH_ERROR.NO_AUTENTICADO, "NO_AUTENTICADO");
      if (ctx.hub.activeRoomOf(id.userId))
        throw new ServerError(AUTH_ERROR.YA_EN_PARTIDA, "YA_EN_PARTIDA");
      return id;
    }

    override onCreate(options: unknown) {
      const opts = CreateOptionsSchema.safeParse(options);
      if (!opts.success)
        throw new Error(`opciones de sala inválidas: ${opts.error.issues[0]?.message}`);
      // DEC-008: semilla aleatoria del servidor (registrada); elegirla solo en desarrollo/tests (PD_ALLOW_SEED=1).
      if (opts.data.seed !== undefined && !ctx.allowSeedOption)
        throw new Error(
          "opciones de sala inválidas: la semilla no se puede elegir en este servidor",
        );
      const seed = opts.data.seed ?? randomInt(0, 0xffffffff);
      const { visibility, vsAi, budget } = opts.data;
      this.prep = new PrepSession({
        matchId: this.roomId,
        config: { visibility, vsAi, ...(budget === undefined ? {} : { budget }) },
        content: ctx.content,
        // DEC-036: instantánea de catálogo al empezar la preparación (se guarda en catalog_snapshots).
        ...(ctx.catalogs ? { catalog: ctx.catalogs.snapshot() } : {}),
        timeoutsMs: ctx.prepTimeoutsMs,
        seed,
        snapshotEvery: ctx.snapshotEvery,
        chatMax: ctx.chatMax,
        chatWindowMs: ctx.chatWindowMs,
      });
      ctx.preps.set(this.roomId, this.prep);
      this.setState(new MatchProjection());
      this.state.phase = this.prep.phase;
      this.state.status = "preparando";
      this.state.eventCount = 0;
      if (visibility === "privada" || vsAi) void this.setPrivate(true);
      // Un único manejador comodín: todo mensaje se valida a mano (DEC-029) y pasa por la cola serie.
      this.onMessage("*", (client, type, message) => {
        this.enqueue(() => this.onClientMessage(client, String(type), message));
      });
      ctx.log(
        `sala ${this.roomId} creada (${visibility}${vsAi ? ", contra la IA" : ""}, semilla ${seed}${opts.data.seed === undefined ? " aleatoria" : ""})`,
      );
    }

    override onJoin(client: Client, _options: unknown, auth?: GameIdentity) {
      const id = (auth ?? client.auth) as GameIdentity | undefined;
      if (!id) throw new ServerError(AUTH_ERROR.NO_AUTENTICADO, "NO_AUTENTICADO");
      if (!ctx.hub.claim(id.userId, id.alias, this.roomId)) {
        throw new ServerError(AUTH_ERROR.YA_EN_PARTIDA, "YA_EN_PARTIDA");
      }
      const { side, out } = this.prep.join({ userId: id.userId, alias: id.alias, isAi: false });
      if (!side) {
        ctx.hub.release(id.userId, this.roomId);
        throw new Error("sala llena o ya en preparación");
      }
      this.sides.set(client.sessionId, side);
      this.state.connected.set(side, true);
      ctx.log(`${this.roomId}: ${id.alias} entra como ${side}`);
      this.deliver(out);
      if (side === "A" && this.prep.config.vsAi) this.seatBot();
      if (this.prep.full) void this.lock();
      this.enqueue(() => undefined); // proyección, lobby y temporizador por la cola serie
    }

    /** T3.5: el bot ocupa el asiento B y recibe sus mensajes como un cliente más. */
    private seatBot() {
      let rng = createRng(this.prep.seed ^ 0x5bd1e995); // aleatoriedad propia del bot (no predice tiradas)
      const factory = ctx.createBot ?? ((o) => new AiBot(o));
      this.botSide = "B";
      this.bot = factory({
        side: "B",
        matchId: this.roomId,
        catalog: this.prep.catalog, // DEC-036: la instantánea (el bot puede usar unidades publicadas)
        rand: () => {
          const [x, next] = nextFloat(rng);
          rng = next;
          return x;
        },
        delayMs: ctx.aiDelayMs,
        send: (raw) => this.enqueue(() => this.deliver(this.prep.handle("B", raw))),
        log: ctx.log,
      });
      ctx.bots.set(this.roomId, this.bot);
      const { out } = this.prep.join({ userId: `ai:${this.roomId}`, alias: "IA", isAi: true });
      this.state.connected.set("B", true);
      this.deliver(out);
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
      this.deliver(this.prep.handle(side, raw));
    }

    override onDrop(client: Client, code?: number) {
      const side = this.sides.get(client.sessionId);
      if (!side) return;
      this.state.connected.set(side, false);
      ctx.log(`${this.roomId}: ${side} caído (código ${code}); ventana ${ctx.reconnectWindowS}s`);
      this.enqueue(() => this.deliver(this.prep.setConnected(side, false)));
      this.allowReconnection(client, ctx.reconnectWindowS).catch(() => {
        // Ventana agotada: cancelación en la preparación, derrota por abandono en la partida (HU-023).
        this.enqueue(() => {
          ctx.log(`${this.roomId}: ${side} no volvió en ${ctx.reconnectWindowS}s`);
          this.sides.delete(client.sessionId);
          this.deliver(this.prep.leave(side));
        });
      });
    }

    override onReconnect(client: Client) {
      const side = this.sides.get(client.sessionId);
      if (!side) return;
      this.state.connected.set(side, true);
      ctx.log(`${this.roomId}: ${side} reconectado`);
      // Estado de preparación y, si se juega, bienvenida (seq e índice); el cliente responde con resync {fromSeq}.
      this.enqueue(() => this.deliver(this.prep.rejoin(side)));
    }

    override onLeave(client: Client, code?: number) {
      const side = this.sides.get(client.sessionId);
      if (!side) return;
      if (code === CloseCode.CONSENTED) {
        this.sides.delete(client.sessionId);
        this.state.connected.set(side, false);
        // Salida voluntaria: antes de jugar cancela (ambos al lobby); jugando es abandono inmediato.
        this.enqueue(() => this.deliver(this.prep.leave(side)));
      }
    }

    override async onDispose() {
      this.clearTimer();
      this.bot?.stop();
      ctx.bots.delete(this.roomId);
      ctx.preps.delete(this.roomId);
      ctx.sessions.delete(this.roomId);
      ctx.hub.removeRoom(this.roomId);
      if (!this.prep) return; // onCreate rechazó las opciones
      this.releaseSeats();
      await this.queue;
      const match = this.prep.match;
      if (match) await ctx.store.save(match.record(), this.owners());
      ctx.log(
        `sala ${this.roomId} destruida (fases ${this.prep.history.join("→")}; ${match?.events.length ?? 0} eventos, ${match?.acceptedCount ?? 0} intenciones)`,
      );
    }

    /** Cola serie (ESP-002 §3). Tras cada paso: proyección, lobby, temporizador y volcado del registro. */
    private enqueue(work: () => void) {
      this.queue = this.queue.then(async () => {
        try {
          work();
        } catch (e) {
          ctx.log(`${this.roomId}: error procesando mensaje: ${String(e)}`);
        }
        await this.afterStep();
      });
    }

    private async afterStep() {
      const prep = this.prep;
      this.state.phase = prep.phase;
      const match = prep.match;
      if (match && !ctx.sessions.has(this.roomId)) ctx.sessions.set(this.roomId, match);
      ctx.hub.upsertRoom({
        roomId: this.roomId,
        host: prep.seat("A")?.alias ?? "",
        players: (prep.seat("A") ? 1 : 0) + (prep.seat("B") ? 1 : 0),
        phase: prep.phase,
        budget: prep.rules.budget,
        listed:
          prep.config.visibility === "publica" &&
          !prep.config.vsAi &&
          prep.phase === "LOBBY" &&
          !prep.closed,
      });
      if (match) this.compete(match);
      if (prep.finished) this.releaseSeats();
      this.armTimer();
      if (prep.closed && !this.closing) {
        // Vuelta al lobby (REQ-032): el `prep` con `cancelled` ya salió; se cierra la sala para ambos.
        this.closing = true;
        void this.lock();
        this.bot?.stop();
        setTimeout(() => void this.disconnect(), CLOSE_DELAY_MS);
      }
      if (match && match.events.length !== this.savedEvents) {
        this.savedEvents = match.events.length;
        this.state.status = match.state?.status ?? "preparando";
        this.state.eventCount = match.events.length;
        await ctx.store.save(match.record(), this.owners());
      }
    }

    /**
     * Ola 1 (carril C). Al empezar la partida anota las unidades publicadas de cada ejército humano (DEC-047); al
     * terminar, si los dos asientos son personas, puntúa la clasificación (DEC-046: contra la IA no se puntúa; el
     * abandono es una derrota más). Un fallo aquí se registra y no detiene la sala.
     */
    private compete(match: MatchSession) {
      const owners = this.owners();
      try {
        if (!this.usesRecorded && match.started) {
          this.usesRecorded = true;
          const armies = match.record().armies.flatMap((a) => {
            const userId = owners[a.side];
            return userId ? [{ userId, unitIds: a.units.map((u) => u.unitId) }] : [];
          });
          ctx.usage?.record(this.roomId, armies);
        }
        if (!this.rated && match.ended) {
          this.rated = true;
          if (owners.A && owners.B) {
            ctx.ranking?.rate({
              matchId: this.roomId,
              userA: owners.A,
              userB: owners.B,
              winner: match.state?.winner ?? null,
            });
          }
        }
      } catch (e) {
        ctx.log(`${this.roomId}: error en clasificación o usos: ${String(e)}`);
      }
    }

    /** Temporizador del tiempo límite de la fase (REQ-032): al vencer, prep.tick() por la cola. */
    private armTimer() {
      const at = this.prep.finished ? null : this.prep.deadline;
      if (at === this.timerAt) return;
      this.clearTimer();
      this.timerAt = at;
      if (at === null) return;
      this.timer = setTimeout(
        () => {
          this.timer = null;
          this.timerAt = null;
          this.enqueue(() => this.deliver(this.prep.tick()));
        },
        Math.max(0, at - Date.now()),
      );
    }

    private clearTimer() {
      if (this.timer) clearTimeout(this.timer);
      this.timer = null;
      this.timerAt = null;
    }

    private releaseSeats() {
      for (const s of ["A", "B"] as const) {
        const seat = this.prep.seat(s);
        if (seat && !seat.isAi) ctx.hub.release(seat.userId, this.roomId);
      }
    }

    private owners() {
      const user = (s: Side) => {
        const seat = this.prep.seat(s);
        return seat && !seat.isAi ? seat.userId : null;
      };
      return { A: user("A"), B: user("B") };
    }

    private deliver(out: readonly Out[]) {
      for (const d of out) {
        if (d.to === "all") {
          this.broadcast(d.msg.type, d.msg.payload);
          this.bot?.receive(d.msg);
        } else if (d.to === this.botSide) {
          this.bot?.receive(d.msg);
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
