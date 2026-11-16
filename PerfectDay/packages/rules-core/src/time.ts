/** Línea de tiempo: costes en UT e iniciativa (DEC-006, ANA-002 §2-4). */

/** coste = trunc(base/2 + max(0, base/2 − (INI<2 ? 0 : floor(INI)))). DEC-006 */
export function initiativeCost(base: number, ini: number): number {
  const reduction = ini < 2 ? 0 : Math.floor(ini);
  return Math.trunc(base / 2 + Math.max(0, base / 2 - reduction));
}

/** Base de la activación inicial, regla aparte de la fórmula de iniciativa (ANA-002 §2). */
export const INITIAL_ACTIVATION_BASE = 10;

/** UT de la primera activación: trunc(10 − INI), con suelo en 0. */
export function initialActivationUt(ini: number): number {
  return Math.max(0, Math.trunc(INITIAL_ACTIVATION_BASE - ini));
}

/** Probabilidad del intento n (1..maxTries) de «¡A por ellos!»: p_n = p0 · decay^(n−1). */
export function chargeProbability(p0: number, decay: number, attempt: number): number {
  return p0 * Math.pow(decay, attempt - 1);
}
