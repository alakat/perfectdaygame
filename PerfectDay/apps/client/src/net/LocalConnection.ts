/**
 * Conexión local: ejecuta rules-core en el navegador (modo práctica contra la IA u hot-seat).
 * Hace el papel del servidor autoritativo (DEC-003): valida propiedad del turno, llama a step()
 * (decide + apply + advance) y hace jugar a la IA de packages/ai en los bandos que no son humanos.
 */
import type { Catalog, GameMap, Side } from "@perfectday/content";
import { chooseIntent, DEFAULT_EVALUATORS, type Evaluator } from "@perfectday/ai";
import { advance, applyAll, initMatch, replay, step } from "@perfectday/rules-core";
import type { ArmyInput, DomainEvent, Intent, MatchState } from "@perfectday/rules-core";
import type {
  ConnectionListener,
  ConnectionUpdate,
  GameConnection,
  IntentResult,
} from "./GameConnection";

export type Controller = "humano" | "ia";

/** Programa una tarea diferida; devuelve la cancelación (inyectable en tests). */
export type Scheduler = (fn: () => void, ms: number) => () => void;

const timeoutScheduler: Scheduler = (fn, ms) => {
  const id = setTimeout(fn, ms);
  return () => clearTimeout(id);
};

export interface LocalConnectionOptions {
  readonly catalog: Catalog;
  readonly map: GameMap;
  readonly armies: readonly ArmyInput[];
  readonly seed: number;
  readonly controllers: Readonly<Record<Side, Controller>>;
  /** Pausa antes de cada intención de la IA (ms). */
  readonly aiDelayMs?: number;
  /** Evaluadores de la IA rival (DEC-045: perfiles); sin indicar, los de siempre. */
  readonly aiEvaluators?: readonly Evaluator[];
  /**
   * Solo pruebas (TC-167): rechaza la próxima intención de ese tipo como lo haría el servidor,
   * sin tocar el estado.
   */
  readonly rejectNext?: Intent["type"] | null;
  readonly scheduler?: Scheduler;
  /**
   * DEC-050 (puzles): ajusta el estado recién creado antes de la primera activación (PV iniciales fijos).
   * Sin indicar, la partida empieza exactamente como siempre.
   */
  readonly prepare?: (state: MatchState) => MatchState;
  /**
   * DEC-050 (puzles): reglas propias del modo; devuelve el motivo por el que se rechaza una intención del
   * jugador (se muestra como cualquier rechazo, con código INTENCION_PROHIBIDA) o null si se permite.
   */
  readonly forbid?: (intent: Intent) => string | null;
  /**
   * La Senda (ESP-009 §4.5, batalla retomable): registro de una partida a medias. Con él, la partida se
   * reconstruye en lugar de crearse: se rehace hasta `MatchStarted`, se aplica `prepare` (PV iniciales, que no
   * son eventos) y se aplican los eventos restantes; el registro continúa desde ahí. Va siempre con `prepare`.
   * Sin indicar, la partida empieza exactamente como siempre.
   */
  readonly resume?: readonly DomainEvent[];
}

export const INTENCION_PROHIBIDA = "INTENCION_PROHIBIDA";

export const RECHAZO_DE_PRUEBA = "RECHAZO_DE_PRUEBA";

/**
 * A-01 (DEC-099, propuesta): tope de la espera de la IA a la vista. Si el tablero no avisa de que ha terminado de
 * animar (pestaña en segundo plano, error de animación), la IA juega igualmente pasado este tiempo.
 */
export const TOPE_ESPERA_VISTA_MS = 8_000;

export class LocalConnection implements GameConnection {
  readonly catalog: Catalog;
  readonly controlledSides: readonly Side[];
  /** Registro completo de eventos (incluida la creación), como el que persistiría el servidor. */
  readonly log: DomainEvent[] = [];
  private state: MatchState;
  private readonly listeners = new Set<ConnectionListener>();
  private readonly controllers: Readonly<Record<Side, Controller>>;
  private readonly aiDelayMs: number;
  private readonly aiEvaluators: readonly Evaluator[] | undefined;
  private readonly scheduler: Scheduler;
  private rejectNext: Intent["type"] | null;
  private readonly forbid: ((intent: Intent) => string | null) | undefined;
  private cancelAi: (() => void) | null = null;
  private closed = false;
  /** A-01 (DEC-099): la vista está animando; la IA no actúa hasta que termine. */
  private vistaOcupada = false;
  private iaEnEspera = false;

  constructor(opts: LocalConnectionOptions) {
    this.catalog = opts.catalog;
    this.controllers = opts.controllers;
    this.controlledSides = (["A", "B"] as const).filter((s) => opts.controllers[s] === "humano");
    this.aiDelayMs = opts.aiDelayMs ?? 600;
    this.aiEvaluators = opts.aiEvaluators;
    this.scheduler = opts.scheduler ?? timeoutScheduler;
    this.rejectNext = opts.rejectNext ?? null;
    this.forbid = opts.forbid;
    const i = opts.resume ? opts.resume.findIndex((e) => e.type === "MatchStarted") : -1;
    if (opts.resume && i >= 0) {
      // Batalla retomable (ESP-009 §4.5).
      const base = replay(opts.resume.slice(0, i + 1));
      const preparado = opts.prepare ? opts.prepare(base) : base;
      this.state = applyAll(preparado, opts.resume.slice(i + 1));
      this.log.push(...opts.resume);
    } else {
      const init = initMatch(opts.catalog, opts.map, opts.armies, opts.seed);
      const prepared = opts.prepare ? opts.prepare(init.state) : init.state; // DEC-050
      const first = advance(prepared, opts.catalog);
      this.state = applyAll(prepared, first);
      this.log.push(...init.events, ...first);
    }
    this.scheduleAi();
  }

  getState(): MatchState {
    return this.state;
  }

  /** DEC-044: el informe de batalla lee el registro completo. */
  eventLog(): readonly DomainEvent[] {
    return this.log;
  }

  subscribe(listener: ConnectionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  send(intent: Intent): Promise<IntentResult> {
    return Promise.resolve(this.handle(intent));
  }

  /**
   * A-01 (DEC-099, propuesta): la vista avisa de que está animando (true) o de que ha terminado (false). Mientras
   * anima, la IA espera; al terminar, juega tras su pausa habitual. No cambia qué decide la IA, solo cuándo.
   */
  setVistaOcupada(ocupada: boolean): void {
    this.vistaOcupada = ocupada;
    if (!ocupada && this.iaEnEspera) {
      this.iaEnEspera = false;
      this.scheduleAi();
    }
  }

  /** D-5 (DEC-098): evaluadores de la IA que juega ese bando (su perfil); null si lo juega una persona. */
  iaDe(side: Side): readonly Evaluator[] | null {
    return this.controllers[side] === "ia" ? (this.aiEvaluators ?? DEFAULT_EVALUATORS) : null;
  }

  close(): void {
    this.closed = true;
    this.cancelAi?.();
    this.cancelAi = null;
    this.listeners.clear();
  }

  private handle(intent: Intent): IntentResult {
    if (this.closed) return this.reject(intent, "CONEXION_CERRADA", "la conexión está cerrada");
    const active = this.state.active ? this.state.units[this.state.active.unitId] : undefined;
    // Propiedad del turno: lo comprueba el «servidor», no el núcleo (ESP-002 §3).
    if (active && this.controllers[active.side] !== "humano") {
      return this.reject(intent, "NO_ES_TU_TURNO", `la unidad activa ${active.id} no es tuya`);
    }
    const prohibida = this.forbid?.(intent) ?? null; // DEC-050
    if (prohibida !== null) return this.reject(intent, INTENCION_PROHIBIDA, prohibida);
    if (this.rejectNext && intent.type === this.rejectNext) {
      this.rejectNext = null;
      return this.reject(intent, RECHAZO_DE_PRUEBA, "rechazo configurado en el servidor de prueba");
    }
    return this.apply(intent);
  }

  private apply(intent: Intent): IntentResult {
    const r = step(this.state, intent, this.catalog);
    if (!r.ok) return this.reject(intent, r.reason, r.message);
    this.state = r.state;
    this.log.push(...r.events);
    this.emit({ kind: "events", events: r.events, state: r.state });
    this.scheduleAi();
    return { ok: true };
  }

  private reject(intent: Intent, reason: string, message: string): IntentResult {
    this.emit({ kind: "rejected", intent, reason, message });
    return { ok: false, reason, message };
  }

  private emit(update: ConnectionUpdate): void {
    for (const l of [...this.listeners]) l(update);
  }

  /** Si la unidad activa es de un bando de la IA, programa su intención. */
  private scheduleAi(): void {
    this.cancelAi?.();
    this.cancelAi = null;
    if (this.closed || this.state.status !== "playing" || !this.state.active) return;
    const active = this.state.units[this.state.active.unitId];
    if (!active || this.controllers[active.side] !== "ia") return;
    if (this.vistaOcupada) {
      // A-01: espera a que el tablero termine de animar; con un tope por si nunca avisa.
      this.iaEnEspera = true;
      this.cancelAi = this.scheduler(() => {
        this.cancelAi = null;
        this.iaEnEspera = false;
        this.playAi();
      }, TOPE_ESPERA_VISTA_MS);
      return;
    }
    this.cancelAi = this.scheduler(() => {
      this.cancelAi = null;
      this.playAi();
    }, this.aiDelayMs);
  }

  private playAi(): void {
    if (this.closed || this.state.status !== "playing" || !this.state.active) return;
    let intent: Intent;
    try {
      intent = chooseIntent(this.state, this.catalog, this.aiEvaluators);
    } catch {
      intent = { type: "EndActivation", unitId: this.state.active.unitId };
    }
    const r = this.apply(intent);
    if (!r.ok) this.apply({ type: "EndActivation", unitId: this.state.active.unitId });
  }
}
