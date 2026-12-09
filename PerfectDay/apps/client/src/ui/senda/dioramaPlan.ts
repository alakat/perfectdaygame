/**
 * Ola 4, P-13 (DEC-110 propuesta): plano del diorama flotante de «Elige tu compañía». Módulo puro: un bloque
 * isométrico pequeño de La Marca con un árbol al fondo y dos rocas en los bordes, y dónde se ponen de pie las minis
 * de la compañía elegida. Como en el mockup D, las minis son el protagonista: hasta cuatro van a doble escala
 * (factor entero, DEC-089) en una fila centrada; con más, a escala real. Sin DOM ni assets.
 */

/** Columnas y filas del bloque (x hacia abajo a la derecha, y hacia abajo a la izquierda). */
export const DIORAMA = { cols: 6, filas: 5 } as const;

/**
 * Terreno del bloque: terrain[y][x]. Árbol al fondo a la izquierda, una roca en la esquina izquierda y otra en el
 * borde derecho, lejos de la fila de las minis.
 */
export const TERRENO_DIORAMA: readonly (readonly string[])[] = Array.from(
  { length: DIORAMA.filas },
  (_, y) =>
    Array.from({ length: DIORAMA.cols }, (_, x) =>
      x === 0 && y === 1
        ? "terrain.tree"
        : (x === 5 && y === 1) || (x === 0 && y === 4)
          ? "terrain.rock"
          : "terrain.grass",
    ),
);

/** Una mini en el diorama: desplazamiento desde el centro del bloque (fracción del ancho, en medios rombos). */
export interface PuestoDiorama {
  /** −0,5..0,5 del ancho del bloque; 0 = centro. */
  readonly dx: number;
  /** En medios altos de rombo (positivo = más adelante y más abajo). */
  readonly dy: number;
}

/** Hasta cuántas minis van a doble escala. */
export const MAX_DOBLE = 4;

/**
 * Puestos de `n` minis, de izquierda a derecha: repartidas en una fila centrada que ocupa más ancho cuanto más son,
 * y en zigzag (una adelante, otra atrás) a partir de cuatro para que no se pisen. `escala` es el factor del sprite.
 */
export function puestosDiorama(n: number): {
  readonly escala: 1 | 2;
  readonly puestos: readonly PuestoDiorama[];
} {
  const k = Math.max(0, Math.floor(n));
  const escala = k <= MAX_DOBLE ? 2 : 1;
  if (k === 0) return { escala, puestos: [] };
  if (k === 1) return { escala, puestos: [{ dx: 0, dy: 0 }] };
  const ancho = Math.min(0.68, 0.2 * (k - 1));
  const zigzag = k >= 4;
  return {
    escala,
    puestos: Array.from({ length: k }, (_, i) => ({
      dx: -ancho / 2 + (ancho * i) / (k - 1),
      dy: zigzag ? (i % 2 === 0 ? 0.6 : -0.6) : 0,
    })),
  };
}
