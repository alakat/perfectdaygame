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
  /**
   * Alto en px del canto del bloque bajo el tablero (sensación de diorama). 0 en la cenital; en la
   * isométrica es solo presentación: la rejilla lógica no tiene alturas (DEC-020).
   */
  readonly relief: number;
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
    relief: 0,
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

/** Holguras de la vista isométrica: aire arriba (árboles y figuras de la fila del fondo) y canto abajo. */
export interface IsoOptions {
  /** Px libres sobre el vértice superior del rombo del mapa. */
  readonly top?: number;
  /** Alto del canto del bloque bajo los bordes delanteros (px). */
  readonly relief?: number;
  /** Escala de fichas y textos respecto al lado del rombo (por defecto 0,5). */
  readonly unitScale?: number;
}

/**
 * Vista isométrica 2:1 (rombos de `tile` × `tile/2`), solo presentación (DEC-020). Con `opts` deja aire
 * arriba para lo que sobresale de la fila del fondo y abajo para el canto del bloque; el clic sigue
 * siendo exacto sobre la cara de arriba del rombo (el mapa no tiene alturas).
 */
export function isometrica(d: Dims, tile: number, opts: IsoOptions = {}): Projection {
  const hw = tile / 2;
  const hh = tile / 4;
  const top = opts.top ?? 0;
  const relief = opts.relief ?? 0;
  const ox = d.rows * hw; // desplazamiento para que x=0 no quede en negativo
  const center = (x: number, y: number): Point => ({
    x: ox + (x - y) * hw,
    y: top + hh + (x + y) * hh,
  });
  return {
    kind: "isometrica",
    width: (d.cols + d.rows) * hw,
    height: top + (d.cols + d.rows) * hh + relief,
    unit: tile * (opts.unitScale ?? 0.5),
    relief,
    cellToWorld: ([x, y]) => center(x, y),
    worldToCell: ({ x, y }) => {
      // Coordenadas continuas de la casilla: el rombo de (cx, cy) es el cuadrado |u-cx|,|v-cy| < 0,5.
      const a = (x - ox) / hw;
      const b = (y - top - hh) / hh;
      // `+ 0` normaliza el -0 que da Math.round(-0,4) (la casilla 0 se compararía mal con toEqual/Object.is).
      const cx = Math.round((a + b) / 2) + 0;
      const cy = Math.round((b - a) / 2) + 0;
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
    // Fila diagonal (x + y) primero: a igual diagonal no se solapan, el desempate por x es estable.
    depth: ([x, y]) => (x + y) * d.cols + x,
  };
}

/**
 * EXP-ARTE (DEC-089): lado del rombo isométrico en px de mundo. Los rombos de suelo aprobados miden 256 × 128: a 128
 * cada píxel del lienzo toma uno de cada dos de la textura (reducción entera) y sprites, aros y obstáculos se pintan
 * a su tamaño real (el Soldado, 96 px: 1,5 alturas de rombo). La cámara o la CSS escalan el lienzo entero.
 */
export const TESELA_ISO = 128;

/**
 * Proyección del tablero. La cenital usa `tile`; la isométrica, rombos de `TESELA_ISO` (fijo, ver arriba), con
 * aire arriba para árboles y figuras y canto de bloque abajo; las fichas, más grandes respecto a la casilla (de
 * pie, sobresalen hacia arriba como en un diorama).
 */
export function makeProjection(kind: ProjectionKind, d: Dims, tile = 56): Projection {
  if (kind !== "isometrica") return cenital(d, tile);
  const t = TESELA_ISO;
  // EXP-CARTUCHO (DEC-086, regla 2): el canto es un cortado que cae hacia la oscuridad; EXP-ARTE: lo bastante alto
  // para que la tira del cortado (a escala 1) llegue a su franja oscura antes de fundirse. Solo cambia el alto del
  // lienzo, no la rejilla. Arriba, aire para el árbol (144 px) de la fila del fondo.
  return isometrica(d, t, { top: t * 0.9, relief: t * 1.9, unitScale: 0.56 });
}
