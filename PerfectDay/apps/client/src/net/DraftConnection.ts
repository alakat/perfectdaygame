/**
 * DEC-053: conexión con movimiento en borrador. Envuelve la conexión real (local o remota) sin cambiar
 * el protocolo: el primer Move de la activación no se envía, se proyecta (draftMove) y la vista recibe
 * el estado proyectado como un lote de eventos marcado `draft`. La siguiente acción envía primero el
 * Move y, si el servidor lo acepta, la acción; si lo rechaza, el borrador se deshace. «Deshacer»
 * vuelve al estado real con una instantánea marcada `undo`. La IA envía con sendDirect (sin borrador).
 */
import type { Catalog, Side } from "@perfectday/content";
import type { Evaluator } from "@perfectday/ai";
import type { DomainEvent, Intent, MatchState } from "@perfectday/rules-core";
import { draftMove, unshownEvents, type Draft } from "../game/draft";
import type {
  ConnectionListener,
  ConnectionUpdate,
  GameConnection,
  IntentResult,
} from "./GameConnection";

export class DraftConnection implements GameConnection {
  readonly catalog: Catalog;
  readonly controlledSides: readonly Side[];
  readonly history?: () => readonly DomainEvent[];
  readonly eventLog?: () => readonly DomainEvent[];
  /** Intenciones enviadas de verdad a la conexión real (las del borrador no cuentan hasta confirmarse). */
  confirmed = 0;
  private enabled: boolean;
  private draft: Draft | null = null;
  /** Eventos del borrador ya mostrados mientras se confirma su Move. */
  private confirming: readonly DomainEvent[] | null = null;
  private readonly listeners = new Set<ConnectionListener>();
  private off: (() => void) | null = null;
  private chain: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly inner: GameConnection,
    enabled: boolean,
  ) {
    this.catalog = inner.catalog;
    this.controlledSides = inner.controlledSides;
    this.enabled = enabled;
    const { history, eventLog } = inner;
    if (history) this.history = () => history.call(inner);
    if (eventLog) this.eventLog = () => eventLog.call(inner);
  }

  /** Movimiento pendiente de confirmar, si lo hay. */
  get pending(): Draft | null {
    return this.draft;
  }

  get draftEnabled(): boolean {
    return this.enabled;
  }

  /** A-01 (DEC-099): la vista anima; la conexión real (la local con IA) espera. */
  setVistaOcupada(ocupada: boolean): void {
    this.inner.setVistaOcupada?.(ocupada);
  }

  /** D-5 (DEC-098): IA del bando, si la conexión real la conoce. */
  iaDe(side: Side): readonly Evaluator[] | null {
    return this.inner.iaDe?.(side) ?? null;
  }

  /** Activa o desactiva el borrador; al desactivarlo, un borrador pendiente se deshace. */
  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) this.undo();
  }

  getState(): MatchState {
    return this.draft?.projected ?? this.inner.getState();
  }

  // La suscripción a la conexión real vive mientras haya oyentes (robusto ante montajes repetidos).
  subscribe(listener: ConnectionListener): () => void {
    this.listeners.add(listener);
    this.off ??= this.inner.subscribe((u) => this.onInner(u));
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.off?.();
        this.off = null;
      }
    };
  }

  /** Acción del jugador: un primer Move va al borrador; cualquier otra confirma el borrador antes. */
  send(intent: Intent): Promise<IntentResult> {
    return this.enqueue(() => this.handle(intent, true));
  }

  /** Envío sin borrador (IA «juega por mí», «Jugada de la IA»); confirma antes un borrador pendiente. */
  sendDirect(intent: Intent): Promise<IntentResult> {
    return this.enqueue(() => this.handle(intent, false));
  }

  /** Deshace el movimiento en borrador: la vista vuelve al estado real. */
  undo(): void {
    if (!this.draft || this.confirming) return;
    this.draft = null;
    this.emit({ kind: "snapshot", state: this.inner.getState(), undo: true });
  }

  /** Solo se da de baja de la conexión real; cerrarla es cosa de quien la creó. */
  close(): void {
    this.off?.();
    this.off = null;
    this.listeners.clear();
  }

  private enqueue(job: () => Promise<IntentResult>): Promise<IntentResult> {
    const run = this.chain.then(job, job);
    this.chain = run;
    return run;
  }

  private async handle(intent: Intent, allowDraft: boolean): Promise<IntentResult> {
    if (allowDraft && this.enabled && !this.draft) {
      const d = draftMove(this.inner.getState(), this.catalog, intent);
      if (d.kind === "borrador") {
        this.draft = d.draft;
        this.emit({
          kind: "events",
          events: d.draft.events,
          state: d.draft.projected,
          draft: true,
        });
        return { ok: true };
      }
      if (d.kind === "rechazo") {
        this.emit({ kind: "rejected", intent, reason: d.reason, message: d.message });
        return { ok: false, reason: d.reason, message: d.message };
      }
    }
    const draft = this.draft;
    if (draft) {
      // Cola de dos pasos: primero el Move del borrador; la acción solo si el servidor lo acepta.
      this.confirming = draft.events;
      const r = await this.forward(draft.move);
      this.confirming = null;
      if (!r.ok) {
        if (this.draft === draft) {
          this.draft = null;
          this.emit({ kind: "snapshot", state: this.inner.getState(), undo: true });
        }
        return r;
      }
      // Aceptado: si el lote del Move aún no ha llegado (servidor remoto), el estado real ya manda.
      if (this.draft === draft) this.draft = null;
    }
    return this.forward(intent);
  }

  private forward(intent: Intent): Promise<IntentResult> {
    this.confirmed += 1;
    return this.inner.send(intent);
  }

  private onInner(u: ConnectionUpdate): void {
    if (u.kind === "events") {
      if (this.confirming) {
        // Lote del Move confirmado: lo ya mostrado como borrador no se repite (ni animación ni registro).
        const { rest, skipped } = unshownEvents(u.events, this.confirming);
        this.confirming = null;
        this.draft = null;
        this.emit({ kind: "events", events: rest, state: u.state, shown: skipped });
        return;
      }
      if (this.draft) {
        // Evento ajeno con un borrador pendiente (p. ej. plazo de turno): el borrador se descarta.
        const base = this.draft.base;
        this.draft = null;
        this.emit({ kind: "snapshot", state: base, undo: true });
      }
    } else if (u.kind === "snapshot") {
      this.draft = null;
    }
    this.emit(u);
  }

  private emit(u: ConnectionUpdate): void {
    for (const l of [...this.listeners]) l(u);
  }
}
