/**
 * Previsualizaciones del editor de armas, apoyos y hechizos (ESP-004 §5): alcance y área sobre una
 * rejilla 9×9 y calculadora de daño esperado frente a una unidad de referencia. Todo con las reglas
 * de rules-core (shapeContains, strikeOutcome): la vista no reimplementa fórmulas.
 */
import type { Attrs, DamageFn, HitFn, Shape } from "@perfectday/content";
import { shapeContains, strikeOutcome, type Cell } from "@perfectday/rules-core";

export const GRID_SIZE = 9;
/** La unidad está en el centro de la rejilla. */
export const GRID_CENTER: Cell = [4, 4];

export interface GridCell {
  readonly x: number;
  readonly y: number;
  readonly center: boolean;
  readonly inReach: boolean;
  readonly inArea: boolean;
  readonly target: boolean;
}

export interface ShapeGrid {
  readonly cells: readonly GridCell[];
  /** Casillas del alcance dentro de la rejilla. */
  readonly reachCount: number;
  /** Casillas afectadas (objetivo + área) si el objetivo está al alcance. */
  readonly areaCount: number;
  readonly targetInReach: boolean;
  /** La forma sale de la rejilla 9×9 (radio > 4): se ve recortada. */
  readonly clipped: boolean;
  /** Representación de texto (evidencias): U unidad, o alcance, X objetivo, * área, · nada. */
  readonly ascii: string;
}

/** ¿(dx, dy) pertenece al área centrada en el objetivo? El objetivo siempre cuenta (DEC-007). */
function inAreaOf(area: Shape | undefined, dx: number, dy: number): boolean {
  if (dx === 0 && dy === 0) return true;
  return area ? shapeContains(area, dx, dy) : false;
}

/**
 * Rejilla 9×9 con la unidad en el centro: alcance (`reach`) desde la unidad y área (`area`)
 * centrada en `target` si el objetivo está al alcance.
 */
export function shapeGrid(reach: Shape, area?: Shape, target?: Cell): ShapeGrid {
  const [cx, cy] = GRID_CENTER;
  const targetInReach =
    target !== undefined && shapeContains(reach, target[0] - cx, target[1] - cy);
  const cells: GridCell[] = [];
  let reachCount = 0;
  let areaCount = 0;
  const rows: string[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    let row = "";
    for (let x = 0; x < GRID_SIZE; x++) {
      const center = x === cx && y === cy;
      const inReach = shapeContains(reach, x - cx, y - cy);
      const isTarget = target !== undefined && x === target[0] && y === target[1];
      const inArea =
        targetInReach && target !== undefined && inAreaOf(area, x - target[0], y - target[1]);
      if (inReach) reachCount += 1;
      if (inArea) areaCount += 1;
      cells.push({ x, y, center, inReach, inArea, target: isTarget });
      row += isTarget ? "X" : inArea ? "*" : center ? "U" : inReach ? "o" : "·";
    }
    rows.push(row);
  }
  const half = Math.floor(GRID_SIZE / 2);
  const clipped =
    reach.max > half || (targetInReach && area !== undefined && area.max > 0 && clipsArea());
  function clipsArea(): boolean {
    if (!target || !area) return false;
    const r = area.max;
    return (
      target[0] - r < 0 ||
      target[1] - r < 0 ||
      target[0] + r >= GRID_SIZE ||
      target[1] + r >= GRID_SIZE
    );
  }
  return { cells, reachCount, areaCount, targetInReach, clipped, ascii: rows.join("\n") };
}

export interface StrikeLike {
  readonly hit: HitFn;
  readonly damage: DamageFn;
  readonly strength: number;
}

export interface ExpectedStrike {
  /** Daño medio por golpe en PV (escala ×100, DEC-018). */
  readonly expected: number;
  readonly min: number;
  readonly max: number;
  /** Probabilidad de crítico y de roce. */
  readonly critP: number;
  readonly weakP: number;
  /** PV del objetivo con su VIT base (rango 1). */
  readonly targetPv: number;
  /** Golpes medios para dejarlo a 0 PV, o null si el daño esperado es 0. */
  readonly hitsToKill: number | null;
}

/**
 * Daño esperado de un golpe: media de strikeOutcome (rules-core) sobre una malla n×n de tiradas
 * r1 (impacto) y r2 (crítico/roce) uniformes, como en una partida (DEC-006, DEC-018).
 */
export function expectedStrike(
  w: StrikeLike,
  attacker: Attrs,
  defender: Attrs,
  scale: number,
  distance = 0,
  n = 40,
  /** Escala de PV del objetivo (DEC-096); por defecto, la misma que la de daño (reglas originales). */
  pvScale: number = scale,
): ExpectedStrike {
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;
  let crit = 0;
  let weak = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const o = strikeOutcome(
        w.hit,
        w.damage,
        w.strength,
        attacker,
        defender,
        (i + 0.5) / n,
        (j + 0.5) / n,
        scale,
        distance,
      );
      sum += o.damage;
      min = Math.min(min, o.damage);
      max = Math.max(max, o.damage);
      if (o.crit) crit += 1;
      if (o.weak) weak += 1;
    }
  }
  const total = n * n;
  const expected = sum / total;
  const targetPv = Math.round(defender.VIT * pvScale);
  return {
    expected,
    min,
    max,
    critP: crit / total,
    weakP: weak / total,
    targetPv,
    hitsToKill: expected > 0 ? Math.ceil(targetPv / expected) : null,
  };
}
