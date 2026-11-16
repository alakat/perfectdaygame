/**
 * Proyección rejilla lógica ↔ pantalla (DEC-020): las reglas trabajan siempre sobre la rejilla
 * ortogonal; la vista solo elige cómo dibujarla. La cenital es la del MVP; la isométrica queda lista
 * para cuando llegue su arte. Módulo puro (sin Phaser) para poder testearlo.
 */
import type { Cell } from "@perfectday/rules-core";

export type ProjectionKind = "cenital" | "isometrica";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Projection {
  readonly kind: ProjectionKind;
  /** Tamaño del lienzo necesario para el mapa completo. */
  readonly width: number;
  readonly height: number;
  /** Centro de la casilla en coordenadas de mundo. */
  cellToWorld(c: Cell): Point;
  /** Casilla bajo un punto de mundo, o null si cae fuera del mapa. */
  worldToCell(p: Point): Cell | null;
  /** Polígono de la casilla (para teselas y resaltados). */
  cellPolygon(c: Cell): Point[];
  /** Orden de dibujado: lo de más abajo en pantalla tapa a lo de arriba. */
  depth(c: Cell): number;
  /** Escala útil para dimensionar fichas y textos. */
  readonly unit: number;
}

interface Dims {
  readonly cols: number;
  readonly rows: number;
}

const inside = (d: Dims, x: number, y: number) => x >= 0 && y >= 0 && x < d.cols && y < d.rows;

/** Vista cenital ortogonal: casillas cuadradas de lado `tile`. */
export function cenital(d: Dims, tile: number): Projection {
  return {
    kind: "cenital",
    width: d.cols * tile,
    height: d.rows * tile,
    unit: tile,
    cellToWorld: ([x, y]) => ({ x: x * tile + tile / 2, y: y * tile + tile / 2 }),
    worldToCell: ({ x, y }) => {
      const cx = Math.floor(x / tile);
      const cy = Math.floor(y / tile);
      return inside(d, cx, cy) ? [cx, cy] : null;
    },
    cellPolygon: ([x, y]) => [
      { x: x * tile, y: y * tile },
      { x: (x + 1) * tile, y: y * tile },
      { x: (x + 1) * tile, y: (y + 1) * tile },
      { x: x * tile, y: (y + 1) * tile },
    ],
    depth: ([x, y]) => y * d.cols + x,
  };
}

/** Vista isométrica 2:1 (rombos de `tile` × `tile/2`), solo presentación (DEC-020). */
export function isometrica(d: Dims, tile: number): Projection {
  const hw = tile / 2;
  const hh = tile / 4;
  const ox = d.rows * hw; // desplazamiento para que x=0 no quede en negativo
  const center = (x: number, y: number): Point => ({ x: ox + (x - y) * hw, y: hh + (x + y) * hh });
  return {
    kind: "isometrica",
    width: (d.cols + d.rows) * hw,
    height: (d.cols + d.rows) * hh,
    unit: tile / 2,
    cellToWorld: ([x, y]) => center(x, y),
    worldToCell: ({ x, y }) => {
      const a = (x - ox) / hw;
      const b = (y - hh) / hh;
      const cx = Math.round((a + b) / 2);
      const cy = Math.round((b - a) / 2);
      return inside(d, cx, cy) ? [cx, cy] : null;
    },
    cellPolygon: ([x, y]) => {
      const c = center(x, y);
      return [
        { x: c.x, y: c.y - hh },
        { x: c.x + hw, y: c.y },
        { x: c.x, y: c.y + hh },
        { x: c.x - hw, y: c.y },
      ];
    },
    depth: ([x, y]) => (x + y) * d.cols + x,
  };
}

export function makeProjection(kind: ProjectionKind, d: Dims, tile = 56): Projection {
  return kind === "isometrica" ? isometrica(d, tile * 1.6) : cenital(d, tile);
}
