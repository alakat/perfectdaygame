/**
 * «Ficha completa» (DEC-077; BRIEF-V2-U, regla cerrada 8; U1-06): si la pantalla recibe `onUnitInfo`,
 * se le pasa el id de la unidad de la partida; si no, se abre la ficha propia. Una unidad caída (o que
 * no existe) no tiene ficha: no se abre nada ni se llama a nadie.
 */
import type { MatchState } from "@perfectday/rules-core";

export function abrirFicha(
  state: MatchState,
  unitId: string,
  onUnitInfo: ((unitId: string) => void) | undefined,
  propia: (unitId: string) => void,
): "onUnitInfo" | "propia" | null {
  if (!state.units[unitId]?.alive) return null;
  if (onUnitInfo) {
    onUnitInfo(unitId);
    return "onUnitInfo";
  }
  propia(unitId);
  return "propia";
}
