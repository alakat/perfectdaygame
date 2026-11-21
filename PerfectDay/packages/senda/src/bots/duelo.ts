/**
 * Duelo de luz (ESP-009 §6, BRIEF-S §4 y §5, R2): rejuega la batalla pendiente con otra luz, con el mismo rival y la
 * misma semilla, cambiando solo `pendiente.luz` (ESP-009 §3.3, regla 10). No pasa por applyAction ni por
 * resolveBattle: el `run` de entrada no cambia. DEC-059, DEC-071 (v2: en élites y jefes, día frente a noche).
 */
import type { Luz } from "@perfectday/content";
import { battleSetup, playBattle } from "../battle";
import type { RunState, SendaCtx } from "../types";

/** Diferencia mínima de valor de luz (`lucesDe().diferencia`) para que una compañía entre en el duelo. */
export const DUELO_DIFERENCIA_MIN = 4;

/**
 * Luces con las que se rejuega una batalla en el duelo de luz (R2; ESP-010 §8.1, indicador 32): día y noche; si la luz
 * propia de la compañía es el crepúsculo, también el crepúsculo (su ventaja se mide frente a la media de día y noche).
 */
export const lucesDelDuelo = (propia: Luz): readonly Luz[] =>
  propia === "crepusculo" ? ["dia", "noche", "crepusculo"] : ["dia", "noche"];

/**
 * ¿Se juega el duelo de luz en la batalla pendiente? (R2, BRIEF-S §5, S2-03): en élites y jefes, en su primer asalto
 * (el duelo rejuega el asalto pendiente), no en la primera batalla de cada acto.
 */
export function hayDuelo(run: RunState): boolean {
  const p = run.pendiente;
  return run.fase === "batalla" && p?.fase === "batalla" && p.asalto === 1 && p.tipo !== "batalla";
}

export interface ResultadoDuelo {
  readonly luz: Luz;
  readonly ganada: boolean;
  readonly atascada: boolean;
}

/** Rejuega la batalla pendiente de `run` (fase "batalla") con cada luz. Fuera de esa fase devuelve []. */
export function dueloDeLuz(
  ctx: SendaCtx,
  run: RunState,
  luces: readonly Luz[],
  maxEvents?: number,
): readonly ResultadoDuelo[] {
  const p = run.pendiente;
  if (run.fase !== "batalla" || p?.fase !== "batalla") return [];
  return luces.map((luz) => {
    const conLuz: RunState = { ...run, pendiente: { ...p, luz } };
    const setup = battleSetup(ctx, conLuz);
    const partida = playBattle(ctx, setup, maxEvents !== undefined ? { maxEvents } : {});
    const s = partida.state;
    return {
      luz,
      ganada: s.status === "ended" && s.winner === "A",
      atascada: partida.atascada,
    };
  });
}
