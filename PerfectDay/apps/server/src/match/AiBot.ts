// T3.5 (REQ-040, HU-031, DEC-003): bot de IA como CLIENTE de sala. Vive en el proceso del servidor, pero solo ve lo
// que vería un cliente (mensajes `prep`, `welcome`, `events`, `snapshot` ya redactados, DEC-032) y solo actúa
// enviando sobres de texto que pasan por la MISMA validación que los de un humano (PrepSession.handle). Nunca
// toca el estado. Elige intenciones con packages/ai (chooseIntent) sobre su copia reconstruida por eventos.
import { chooseIntent } from "@perfectday/ai";
import type { Catalog, Side } from "@perfectday/content";
import {
  PROTOCOL_VERSION,
  applyMatchEvents,
  randomArmy,
  type MatchEvent,
  type PrepState,
} from "@perfectday/protocol";
import { emptyState, type MatchState } from "@perfectday/rules-core";
import type { OutMessage } from "./PrepSession";

/** Lo que la sala necesita de un bot: entregarle mensajes y pararlo. */
export interface RoomBot {
  receive(msg: OutMessage): void;
  stop(): void;
}

export interface BotOptions {
  readonly side: Side;
  readonly matchId: string;
  readonly catalog: Catalog;
  /** Aleatoriedad del bot (composición del ejército), independiente de la semilla de la partida (DEC-008). */
  readonly rand: () => number;
  /** Pausa antes de cada acción (ms). */
  readonly delayMs: number;
  /** Envía un sobre de texto por el mismo camino que un cliente. */
  readonly send: (raw: string) => void;
  readonly log?: (line: string) => void;
}

export type BotFactory = (o: BotOptions) => RoomBot;

export class AiBot implements RoomBot {
  private seq = 0;
  private stopped = false;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly done = new Set<string>();
  private base: MatchState | null = null;
  private baseIndex = 0;
  private tail: MatchEvent[] = [];
  private state: MatchState | null = null;
  private playedAt = -1;
  private lastIntentSeq = -1;

  constructor(private readonly o: BotOptions) {}

  receive(msg: OutMessage): void {
    if (this.stopped) return;
    switch (msg.type) {
      case "prep":
        this.onPrep(msg.payload);
        break;
      case "welcome":
        this.seq = Math.max(this.seq, msg.payload.lastSeq ?? 0);
        this.send("resync", { fromSeq: this.baseIndex + this.tail.length });
        break;
      case "snapshot":
        this.base = msg.payload.state as MatchState;
        this.baseIndex = msg.payload.lastEventSeq + 1;
        this.tail = [];
        this.state = this.base;
        this.maybePlay();
        break;
      case "events": {
        const next = this.baseIndex + this.tail.length;
        const { fromSeq } = msg.payload;
        if (fromSeq > next) {
          this.send("resync", { fromSeq: next });
          return;
        }
        const fresh = (msg.payload.events as MatchEvent[]).slice(next - fromSeq);
        if (fresh.length === 0) return;
        this.tail.push(...fresh);
        this.state = applyMatchEvents(this.state ?? this.base ?? emptyState(), fresh);
        this.maybePlay();
        break;
      }
      case "rejected":
        // Una intención propia rechazada (no debería pasar: la IA valida con decide()). Para no bloquear la
        // partida, cierra la activación como haría un jugador.
        if (msg.payload.seq !== null && msg.payload.seq === this.lastIntentSeq) {
          this.o.log?.(
            `bot ${this.o.side}: intención rechazada (${msg.payload.code}); termina la activación`,
          );
          const unitId = this.state?.active?.unitId;
          if (unitId && this.state?.units[unitId]?.side === this.o.side) {
            this.later(() => this.send("intent", { intent: { type: "EndActivation", unitId } }));
          }
        }
        break;
      case "ended":
        this.stop();
        break;
      default:
        break;
    }
  }

  stop(): void {
    this.stopped = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
  }

  private onPrep(p: PrepState) {
    const once = (key: string, fn: () => void) => {
      if (this.done.has(key)) return;
      this.done.add(key);
      this.later(fn);
    };
    switch (p.phase) {
      case "INVITADO":
        if (!p.me.accepted) once("accept", () => this.send("accept", {}));
        break;
      case "EJERCITOS":
        if (!p.me.army) {
          once("army", () =>
            this.send("submitArmy", { army: randomArmy(this.o.catalog, p.rules, this.o.rand) }),
          );
        }
        break;
      case "MAPA":
        if (p.me.isHost) {
          const id = p.availableMaps[0]?.id;
          if (id) once("map", () => this.send("chooseMap", { mapId: id }));
        }
        break;
      case "DESPLIEGUE":
        if (!p.me.deployed) once("deploy", () => this.send("autoDeploy", {}));
        break;
      case "LISTOS":
        if (!p.me.ready) once("ready", () => this.send("ready", {}));
        break;
      case "LOBBY":
        if (p.cancelled) this.stop();
        break;
      default:
        break;
    }
  }

  private get myTurn(): boolean {
    const s = this.state;
    return !!s?.active && s.status === "playing" && s.units[s.active.unitId]?.side === this.o.side;
  }

  private maybePlay() {
    if (!this.myTurn) return;
    const at = this.baseIndex + this.tail.length;
    if (this.playedAt === at) return;
    this.playedAt = at;
    this.later(() => {
      // El estado puede haber cambiado durante la pausa: se decide con el más reciente.
      if (!this.myTurn || !this.state || this.baseIndex + this.tail.length !== at) return;
      this.lastIntentSeq = this.send("intent", {
        intent: chooseIntent(this.state, this.o.catalog),
      });
    });
  }

  private later(fn: () => void) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      if (!this.stopped) fn();
    }, this.o.delayMs);
    this.timers.add(t);
  }

  private send(type: string, payload: unknown): number {
    const seq = ++this.seq;
    this.o.send(
      JSON.stringify({ v: PROTOCOL_VERSION, matchId: this.o.matchId, seq, type, payload }),
    );
    return seq;
  }
}
