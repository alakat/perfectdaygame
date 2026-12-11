/**
 * Generador pseudoaleatorio reproducible con estado serializable (DEC-008).
 * Sin singletons: el estado del generador viaja dentro de MatchState y cada tirada
 * consumida se copia en el evento de dominio que la usa; apply() avanza el estado.
 */

/** sfc32 sembrado con splitmix32; "script" reproduce una lista fija de tiradas (tests y herramientas). */
export type RngState =
  | { readonly kind: "sfc32"; readonly s: readonly [number, number, number, number] }
  | { readonly kind: "script"; readonly rolls: readonly number[]; readonly index: number };

function splitmix32(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x9e3779b9) >>> 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  };
}

function sfc32Step(
  s: readonly [number, number, number, number],
): [number, [number, number, number, number]] {
  let [a, b, c, d] = s;
  const t = (((a + b) >>> 0) + d) >>> 0;
  d = (d + 1) >>> 0;
  a = (b ^ (b >>> 9)) >>> 0;
  b = (c + (c << 3)) >>> 0;
  c = ((c << 21) | (c >>> 11)) >>> 0;
  c = (c + t) >>> 0;
  return [t, [a, b, c, d]];
}

/** Crea el generador de una partida a partir de su semilla (entero; se usa módulo 2^32). DEC-008 */
export function createRng(seed: number): RngState {
  const sm = splitmix32(Math.trunc(seed));
  let s: [number, number, number, number] = [sm(), sm(), sm(), sm()];
  for (let i = 0; i < 12; i++) s = sfc32Step(s)[1];
  return { kind: "sfc32", s };
}

/** Generador con tiradas fijadas de antemano, valores en [0, 1). Útil para tests golden. */
export function scriptedRng(rolls: readonly number[]): RngState {
  for (const r of rolls) {
    if (!(r >= 0 && r < 1)) throw new RangeError(`tirada fuera de [0,1): ${r}`);
  }
  return { kind: "script", rolls: [...rolls], index: 0 };
}

/** Siguiente tirada uniforme en [0, 1) y el nuevo estado (función pura). */
export function nextFloat(rng: RngState): [number, RngState] {
  if (rng.kind === "script") {
    const v = rng.rolls[rng.index];
    if (v === undefined) throw new Error("guion de tiradas agotado");
    return [v, { kind: "script", rolls: rng.rolls, index: rng.index + 1 }];
  }
  const [t, s] = sfc32Step(rng.s);
  return [t / 4294967296, { kind: "sfc32", s }];
}

/** Las n tiradas siguientes sin consumirlas (las consume apply() al aplicar el evento). */
export function peekRolls(rng: RngState, n: number): number[] {
  const out: number[] = [];
  let r = rng;
  for (let i = 0; i < n; i++) {
    const [v, next] = nextFloat(r);
    out.push(v);
    r = next;
  }
  return out;
}

/** Avanza el generador n tiradas. */
export function advanceRng(rng: RngState, n: number): RngState {
  let r = rng;
  for (let i = 0; i < n; i++) r = nextFloat(r)[1];
  return r;
}

/**
 * Extremos de una tirada del generador de partida: sfc32 devuelve k / 2^32 con k entero, así que la mayor tirada
 * posible es (2^32 − 1) / 2^32 y la menor positiva 1 / 2^32. Los usa la previsión de golpes para acotar. DEC-095
 */
export const ROLL_MIN = 1 / 4294967296;
export const ROLL_MAX = 4294967295 / 4294967296;
