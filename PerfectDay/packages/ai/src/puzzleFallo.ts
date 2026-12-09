/**
 * Ola 4, A-23 (DEC-115 propuesta): por qué se ha fallado un puzle, desde el núcleo (DEC-079: la interfaz solo lo
 * pinta). Complementa a `puzzleStatus`: cuando el veredicto es «fallado», dice la causa y qué objetivos siguen en pie.
 */
import type { Puzzle } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";

export interface ObjetivoEnPie {
  /** Id de la unidad en la partida («B1», «B2»…). */
  readonly id: string;
  readonly unitId: string;
  readonly pv: number;
  readonly maxPv: number;
}

export interface FalloPuzle {
  /**
   * `limite`: se empezó una activación propia más allá del límite sin cumplir el objetivo.
   * `derrota`: la partida terminó con la victoria del rival (cayeron tus unidades).
   * `fin`: la partida terminó de otro modo (empate, atasco) sin cumplir el objetivo.
   */
  readonly causa: "limite" | "derrota" | "fin";
  /** Unidades del objetivo que siguen vivas, con su vida restante. */
  readonly enPie: readonly ObjetivoEnPie[];
  /** Unidades propias caídas. */
  readonly propiasCaidas: number;
}

/** Causa del fallo de un puzle; null si no está fallado (resuelto o en curso). */
export function puzzleFailure(puzzle: Puzzle, state: MatchState, used: number): FalloPuzle | null {
  const o = puzzle.objective;
  const objetivo =
    o.kind === "eliminar"
      ? o.targets
      : state.unitOrder.filter((id) => state.units[id]?.side === "B");
  const enPie = objetivo.flatMap((id) => {
    const u = state.units[id];
    return u?.alive ? [{ id, unitId: u.unitId, pv: u.maxPv - u.damage, maxPv: u.maxPv }] : [];
  });
  if (enPie.length === 0) return null; // objetivo cumplido
  const terminada = state.status === "ended";
  if (!terminada && used <= puzzle.limit) return null; // en curso
  const propiasCaidas = state.unitOrder.filter((id) => {
    const u = state.units[id];
    return u?.side === "A" && !u.alive;
  }).length;
  const causa = used > puzzle.limit ? "limite" : state.winner === "B" ? "derrota" : "fin";
  return { causa, enPie, propiasCaidas };
}
