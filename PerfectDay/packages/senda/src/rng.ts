/**
 * Subsemillas y generador de los sorteos de La Senda (DEC-058, ESP-009 §4.2). Cada sorteo usa su propia
 * subsemilla, de modo que lo que pasa en una parada no cambia lo que se sortea en otra.
 */
import { stableHash } from "@perfectday/content";

/** Entero de los 8 primeros dígitos hexadecimales de stableHash([seed, ...etiquetas]): 0 … 4 294 967 295. */
export function subSeed(seed: number, ...etiquetas: readonly (string | number)[]): number {
  return parseInt(stableHash([seed, ...etiquetas]).slice(7, 15), 16);
}

/** mulberry32, como el del reto diario: genera tiradas en [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Generador de un sorteo concreto. */
export const rngFor = (seed: number, ...etiquetas: readonly (string | number)[]): (() => number) =>
  mulberry32(subSeed(seed, ...etiquetas));

/** Un elemento al azar (uniforme). */
export function pick<T>(xs: readonly T[], rand: () => number): T {
  const v = xs[Math.floor(rand() * xs.length) % xs.length];
  if (v === undefined) throw new Error("pick: lista vacía");
  return v;
}

/** Índice al azar con pesos (los pesos ≤ 0 nunca salen); -1 si ninguno pesa. */
export function pickWeightedIndex(pesos: readonly number[], rand: () => number): number {
  const total = pesos.reduce((s, p) => s + Math.max(0, p), 0);
  if (total <= 0) return -1;
  const target = rand() * total;
  let acc = 0;
  for (let i = 0; i < pesos.length; i++) {
    const p = Math.max(0, pesos[i] ?? 0);
    acc += p;
    if (p > 0 && target < acc) return i;
  }
  for (let i = pesos.length - 1; i >= 0; i--) if ((pesos[i] ?? 0) > 0) return i;
  return -1;
}
