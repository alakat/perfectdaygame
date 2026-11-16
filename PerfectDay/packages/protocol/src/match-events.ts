// T2.2 (ESP-002 §5, DEC-009): eventos del registro de partida = eventos de dominio de rules-core + eventos propios de sala.
// rules-core no conoce el abandono (HU-023): la sala lo registra como evento propio y este reductor lo aplica,
// de modo que servidor, cliente y repetición reconstruyen el mismo estado a partir del MISMO registro.
import { z } from "zod";
import { applyAll, emptyState, type DomainEvent, type MatchState } from "@perfectday/rules-core";

const side = z.enum(["A", "B"]);

/** Eventos de sala: hechos decididos por la sala (no por el núcleo de reglas). */
export const RoomEventSchema = z.discriminatedUnion("type", [
  /** La ventana de reconexión expiró (o el jugador salió voluntariamente): derrota por abandono. */
  z.strictObject({
    type: z.literal("MatchAbandoned"),
    side,
    winner: side,
    reason: z.literal("abandono"),
  }),
]);
export type RoomEvent = z.infer<typeof RoomEventSchema>;
export const ROOM_EVENT_TYPES: ReadonlySet<string> = new Set(["MatchAbandoned"]);

/** Evento del registro de partida: lo que viaja en el mensaje `events` y se guarda en el registro. */
export type MatchEvent = DomainEvent | RoomEvent;

export const isRoomEvent = (e: { readonly type: string }): e is RoomEvent =>
  ROOM_EVENT_TYPES.has(e.type);

/** Reductor del registro de partida: delega en rules-core y aplica los eventos de sala. */
export function applyMatchEvent(state: MatchState, e: MatchEvent): MatchState {
  if (isRoomEvent(e)) {
    // MatchAbandoned: la partida termina sin pasar por el núcleo (no consume aleatoriedad).
    return { ...state, status: "ended", winner: e.winner, endReason: e.reason, active: null };
  }
  return applyAll(state, [e]);
}

export function applyMatchEvents(state: MatchState, events: readonly MatchEvent[]): MatchState {
  return events.reduce(applyMatchEvent, state);
}

/** Repetición desde el registro completo (equivale a rules-core replay() más los eventos de sala). */
export function replayMatchEvents(events: readonly MatchEvent[]): MatchState {
  return applyMatchEvents(emptyState(), events);
}
