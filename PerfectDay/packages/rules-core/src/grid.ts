/**
 * Rejilla lógica ortogonal (DEC-010, DEC-020) y formas de alcance/área como primitivas (DEC-005).
 * Sin línea de visión ni bloqueo por terreno o unidades interpuestas (DEC-014).
 */
import type { GameMap, Shape } from "@perfectday/content";

/** [x, y]: x a la derecha, y hacia abajo. */
export type Cell = readonly [number, number];

export const cellKey = (c: Cell): string => `${c[0]},${c[1]}`;
export const sameCell = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];
export const manhattan = (a: Cell, b: Cell): number =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
export const floorEuclid = (a: Cell, b: Cell): number =>
  Math.floor(Math.hypot(a[0] - b[0], a[1] - b[1]));

export function inBounds(map: GameMap, c: Cell): boolean {
  return (
    Number.isInteger(c[0]) &&
    Number.isInteger(c[1]) &&
    c[0] >= 0 &&
    c[1] >= 0 &&
    c[0] < map.width &&
    c[1] < map.height
  );
}

/** Vecinos ortogonales en orden fijo (E, O, S, N) para que las rutas sean deterministas. */
export const NEIGHBOURS: readonly Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * ¿El desplazamiento (dx, dy) pertenece a la forma? Las exclusiones se comparan en valor
 * absoluto (simétricas): exclude [[1,1]] quita las 4 diagonales (±1,±1), como el arco original.
 */
export function shapeContains(shape: Shape, dx: number, dy: number): boolean {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  let d: number;
  switch (shape.kind) {
    case "cross": // DEC-007: la lanza es una cruz de radio 2 (BUG-005 corregido)
      if (ax !== 0 && ay !== 0) return false;
      d = ax + ay;
      break;
    case "manhattan":
      d = ax + ay;
      break;
    case "square":
      d = Math.max(ax, ay);
      break;
  }
  if (d < shape.min || d > shape.max) return false;
  if (shape.exclude?.some(([ex, ey]) => Math.abs(ex) === ax && Math.abs(ey) === ay)) return false;
  return true;
}

/** Casillas de la forma centrada en origin y dentro del mapa, en orden fila a fila (y, x). */
export function shapeCells(shape: Shape, origin: Cell, map: GameMap): Cell[] {
  const out: Cell[] = [];
  const r = shape.max;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const c: Cell = [origin[0] + dx, origin[1] + dy];
      if (inBounds(map, c) && shapeContains(shape, dx, dy)) out.push(c);
    }
  }
  return out;
}

/** Validación de alcance: usa exactamente la misma regla que shapeCells (nunca divergen, BUG-005). */
export function inShape(shape: Shape, origin: Cell, target: Cell, map: GameMap): boolean {
  return (
    inBounds(map, target) && shapeContains(shape, target[0] - origin[0], target[1] - origin[1])
  );
}
