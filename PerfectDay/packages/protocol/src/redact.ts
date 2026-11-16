// DEC-008: la semilla y el estado del generador nunca salen del servidor.
// Lo que se envía a los clientes es una vista sin ellos; los clientes solo replican tiradas ya registradas en los eventos.
import { createRng, type MatchState } from "@perfectday/rules-core";
import type { MatchEvent } from "./match-events";

const HIDDEN_SEED = 0;

export function redactState(state: MatchState): MatchState {
  return { ...state, seed: HIDDEN_SEED, rng: createRng(HIDDEN_SEED) };
}

export function redactEvent(event: MatchEvent): MatchEvent {
  return event.type === "MatchCreated" ? ({ ...event, seed: HIDDEN_SEED } as MatchEvent) : event;
}

export const redactEvents = (events: readonly MatchEvent[]): MatchEvent[] =>
  events.map(redactEvent);

/** Vista comparable entre servidor y clientes: el estado sin semilla ni generador (para hashes de coherencia). */
export function publicView(state: MatchState): Omit<MatchState, "seed" | "rng"> {
  return Object.fromEntries(
    Object.entries(state).filter(([k]) => k !== "seed" && k !== "rng"),
  ) as Omit<MatchState, "seed" | "rng">;
}
