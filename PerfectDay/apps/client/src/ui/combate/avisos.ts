/**
 * Avisos de combate (DEC-077; BRIEF-V2-U, regla cerrada 8; U2-01): la propiedad `avisos` de
 * `MatchScreen` marca unidades de la partida con un texto («lleva Sentencia»). Cada unidad marcada
 * enseña una insignia con ese texto en el tablero y en su ficha de la línea de tiempo. Un id que no es
 * de ninguna unidad, una unidad caída o un texto vacío se ignoran; sin `avisos`, no hay ninguno.
 */
import type { Cell, MatchState } from "@perfectday/rules-core";

/** Icono de la insignia de aviso (biblioteca de arte, regla cerrada 11 de ESP-012). */
export const ICONO_AVISO = "ui.combate.peligro";

export interface AvisoUnidad {
  readonly unitId: string;
  readonly texto: string;
  readonly pos: Cell;
}

/** Avisos que se pintan: solo unidades vivas de la partida, en el orden de `unitOrder`. */
export function avisosVisibles(
  state: MatchState,
  avisos: Readonly<Record<string, string>> | undefined,
): readonly AvisoUnidad[] {
  if (!avisos) return [];
  const out: AvisoUnidad[] = [];
  for (const id of state.unitOrder) {
    const u = state.units[id];
    const texto = Object.prototype.hasOwnProperty.call(avisos, id) ? avisos[id] : undefined;
    if (!u?.alive || typeof texto !== "string" || texto.trim() === "") continue;
    out.push({ unitId: id, texto: texto.trim(), pos: u.pos });
  }
  return out;
}
