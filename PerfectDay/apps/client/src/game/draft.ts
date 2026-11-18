/**
 * DEC-053: movimiento en borrador (lógica pura). El clic de mover no envía la intención Move: se
 * calcula el estado proyectado con el mismo núcleo que el servidor (step = decide + apply + advance)
 * y la intención se guarda hasta la siguiente acción, que envía Move y la acción seguidas. El
 * servidor sigue siendo la autoridad (DEC-003): si rechaza el Move, el borrador se deshace.
 */
import type { Catalog } from "@perfectday/content";
import { step, type DomainEvent, type Intent, type MatchState } from "@perfectday/rules-core";

export type MoveIntent = Extract<Intent, { type: "Move" }>;

/** Movimiento pendiente de confirmar. */
export interface Draft {
  readonly move: MoveIntent;
  /** Estado real (de la conexión) cuando se hizo el borrador: al deshacer se vuelve a él. */
  readonly base: MatchState;
  /** Estado tras aplicar el Move sin enviarlo: lo que ven tablero y paneles. */
  readonly projected: MatchState;
  /** Eventos del Move proyectado (ya mostrados en el tablero). */
  readonly events: readonly DomainEvent[];
}

export type DraftResult =
  /** El Move va al borrador. */
  | { readonly kind: "borrador"; readonly draft: Draft }
  /** El núcleo lo rechazaría: se muestra el rechazo sin enviar nada. */
  | { readonly kind: "rechazo"; readonly reason: string; readonly message: string }
  /** No es un primer movimiento normal (o cierra la activación): se envía directamente. */
  | { readonly kind: "directo" };

/**
 * Decide qué hacer con una intención Move. Solo el primer movimiento de la activación va al borrador:
 * tras una carga («¡A por ellos!») o si el Move cerrara la activación, se envía como siempre.
 */
export function draftMove(state: MatchState, catalog: Catalog, intent: Intent): DraftResult {
  if (intent.type !== "Move" || state.status !== "playing" || !state.active)
    return { kind: "directo" };
  if (state.active.moved || state.active.unitId !== intent.unitId) return { kind: "directo" };
  const r = step(state, intent, catalog);
  if (!r.ok) return { kind: "rechazo", reason: r.reason, message: r.message };
  // Si el Move cambia de activación o termina la partida, mostrarlo «a medias» engañaría.
  if (r.state.status !== "playing" || r.state.active?.unitId !== intent.unitId)
    return { kind: "directo" };
  return {
    kind: "borrador",
    draft: { move: intent, base: state, projected: r.state, events: r.events },
  };
}

/**
 * Eventos del Move confirmado que faltan por mostrar: los primeros ya se animaron como borrador, así
 * que se quitan si coinciden en tipo y orden (si no coinciden, se muestran todos).
 */
export function unshownEvents(
  events: readonly DomainEvent[],
  shown: readonly DomainEvent[],
): { readonly rest: readonly DomainEvent[]; readonly skipped: number } {
  const same = shown.length <= events.length && shown.every((e, i) => events[i]?.type === e.type);
  return same
    ? { rest: events.slice(shown.length), skipped: shown.length }
    : { rest: events, skipped: 0 };
}

/** Clave de la preferencia (localStorage). */
export const PREF_BORRADOR = "pd.borrador";

/** Preferencia del jugador: activada salvo que se haya guardado "0" (sin almacenamiento, activada). */
export function readDraftPref(storage: () => Storage | null): boolean {
  try {
    return storage()?.getItem(PREF_BORRADOR) !== "0";
  } catch {
    return true;
  }
}

export function writeDraftPref(storage: () => Storage | null, on: boolean): void {
  try {
    storage()?.setItem(PREF_BORRADOR, on ? "1" : "0");
  } catch {
    // Sin almacenamiento la preferencia dura lo que dure la página.
  }
}

/** Modos en los que se ofrece el borrador (DEC-053): en línea y tutorial, no. */
export function draftAllowed(modo: string): boolean {
  return modo !== "online" && modo !== "tutorial";
}
