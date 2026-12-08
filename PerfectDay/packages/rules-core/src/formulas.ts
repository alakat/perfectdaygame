/**
 * Fórmulas de combate en dos fases (DEC-006, ANA-004 §3-4), parametrizadas por datos (DEC-005).
 * El daño se calcula en unidades de VIT y se convierte a PV enteros (escala ×100) al aplicarlo (DEC-018).
 */
import type { Attr, Attrs, DamageFn, HitFn } from "@perfectday/content";
import { ROLL_MAX } from "./rng";

/** Multiplicador de impacto: max(min, base + attrCoef·(atq − def) + luck·(r1 − 0.5) − distanceFalloff·d). */
export function hitModifier(
  hit: HitFn,
  attacker: Attrs,
  defender: Attrs,
  r1: number,
  distance = 0,
): number {
  const v =
    hit.base +
    hit.attrCoef * (attacker[hit.attack] - defender[hit.defense]) +
    hit.luck * (r1 - 0.5) -
    hit.distanceFalloff * distance;
  return Math.max(hit.min, v);
}

/** Fuerza bruta: max(min, sourceCoef·src + fuerza − def), menos distanceFalloff·d con suelo 0. */
export function baseDamage(
  dmg: DamageFn,
  strength: number,
  attacker: Attrs,
  defender: Attrs,
  distance = 0,
): number {
  const raw = Math.max(
    dmg.min,
    dmg.sourceCoef * attacker[dmg.source] + strength - defender[dmg.defense],
  );
  return Math.max(0, raw - dmg.distanceFalloff * distance);
}

/** Crítico si r2 ≥ critAt, roce si r2 ≤ weakAt (DEC-018: se informan en el evento). */
export function damageMultiplier(
  dmg: DamageFn,
  r2: number,
): { multiplier: number; crit: boolean; weak: boolean } {
  if (r2 >= dmg.critAt) return { multiplier: dmg.critMult, crit: true, weak: false };
  if (r2 <= dmg.weakAt) return { multiplier: dmg.weakMult, crit: false, weak: true };
  return { multiplier: 1, crit: false, weak: false };
}

/**
 * Redondeo a entero al aplicar el daño (DEC-018): al más cercano, mitades hacia arriba.
 * El épsilon absorbe el error binario de productos como 2.2·100 = 220.00000000000003.
 */
export function toPv(value: number, scale: number): number {
  return Math.floor(value * scale + 0.5 + 1e-9);
}

export interface StrikeOutcome {
  readonly hitMod: number;
  readonly baseDamage: number;
  readonly multiplier: number;
  readonly crit: boolean;
  readonly weak: boolean;
  /** Daño en PV enteros (escala ×100). */
  readonly damage: number;
}

/**
 * Golpe completo con dos tiradas: r1 (impacto) y r2 (crítico/roce). DEC-018
 * Con `condicional` (DEC-096, D-2) el crítico no sale de r2: lo decide quien llama por condiciones visibles
 * (critico.ts) y no hay roce; r2 se ignora.
 */
export function strikeOutcome(
  hit: HitFn,
  dmg: DamageFn,
  strength: number,
  attacker: Attrs,
  defender: Attrs,
  r1: number,
  r2: number,
  scale: number,
  distance = 0,
  condicional?: { readonly crit: boolean },
): StrikeOutcome {
  const hitMod = hitModifier(hit, attacker, defender, r1, distance);
  const base = baseDamage(dmg, strength, attacker, defender, distance);
  const m = condicional
    ? { multiplier: condicional.crit ? dmg.critMult : 1, crit: condicional.crit, weak: false }
    : damageMultiplier(dmg, r2);
  return {
    hitMod,
    baseDamage: base,
    multiplier: m.multiplier,
    crit: m.crit,
    weak: m.weak,
    damage: toPv(base * hitMod * m.multiplier, scale),
  };
}

/**
 * Término legible de la fórmula de un golpe (DEC-095). `value` va en unidades de daño (parte "bruto": × escala =
 * PV) o en fracción del multiplicador de impacto (parte "impacto": 0,2 = +20 %). Los términos de atributo llevan el
 * atributo y el coeficiente con signo (`value = coef · atributo efectivo`) para repartirlos por origen.
 */
export interface FormulaTerm {
  readonly part: "bruto" | "impacto";
  readonly kind: "arma" | "atacante" | "defensor" | "base" | "distancia" | "suelo";
  readonly attr?: Attr;
  readonly coef?: number;
  readonly value: number;
}

export interface StrikeExplanation {
  /** Fuerza bruta: exactamente baseDamage(). */
  readonly bruto: number;
  /** Multiplicador de impacto con la tirada central (r1 = 0,5): exactamente hitModifier(). */
  readonly impacto: number;
  /** Multiplicador de impacto con la peor y con la mejor tirada. */
  readonly impactoMin: number;
  readonly impactoMax: number;
  /** Sumandos: los de cada parte suman `bruto` e `impacto`. */
  readonly terms: readonly FormulaTerm[];
  /** Multiplicadores del crítico y del roce (su probabilidad la mide la previsión resolviendo el motor). */
  readonly critMultiplier: number;
  readonly weakMultiplier: number;
}

const EPS_TERM = 1e-9;

/**
 * Explica un golpe como suma de términos (DEC-095). Vive junto a las fórmulas para cambiar con ellas: los términos
 * nominales (arma, atributo, defensa, base) se listan aquí y un término «suelo» los CIERRA contra el valor real de
 * baseDamage() y hitModifier(); la caída por distancia se mide como diferencia de esas mismas funciones. Así los
 * totales nunca se apartan del motor: si la fórmula cambia y esta lista no, la diferencia aparece como «suelo».
 */
export function explainStrike(
  hit: HitFn,
  dmg: DamageFn,
  strength: number,
  attacker: Attrs,
  defender: Attrs,
  distance = 0,
): StrikeExplanation {
  const terms: FormulaTerm[] = [];
  const add = (t: FormulaTerm) => {
    if (t.kind === "arma" || t.kind === "base" || Math.abs(t.value) > EPS_TERM) terms.push(t);
  };
  const sum = (part: FormulaTerm["part"]) =>
    terms.reduce((s, t) => (t.part === part ? s + t.value : s), 0);

  // Fuerza bruta.
  add({ part: "bruto", kind: "arma", value: strength });
  add({
    part: "bruto",
    kind: "atacante",
    attr: dmg.source,
    coef: dmg.sourceCoef,
    value: dmg.sourceCoef * attacker[dmg.source],
  });
  add({
    part: "bruto",
    kind: "defensor",
    attr: dmg.defense,
    coef: -1,
    value: -defender[dmg.defense],
  });
  const near = baseDamage(dmg, strength, attacker, defender, 0);
  add({ part: "bruto", kind: "suelo", value: near - sum("bruto") });
  const bruto = baseDamage(dmg, strength, attacker, defender, distance);
  add({ part: "bruto", kind: "distancia", value: bruto - near });

  // Multiplicador de impacto con la tirada central.
  add({ part: "impacto", kind: "base", value: hit.base });
  add({
    part: "impacto",
    kind: "atacante",
    attr: hit.attack,
    coef: hit.attrCoef,
    value: hit.attrCoef * attacker[hit.attack],
  });
  add({
    part: "impacto",
    kind: "defensor",
    attr: hit.defense,
    coef: -hit.attrCoef,
    value: -hit.attrCoef * defender[hit.defense],
  });
  const centre = hitModifier(hit, attacker, defender, 0.5, 0);
  add({ part: "impacto", kind: "suelo", value: centre - sum("impacto") });
  const impacto = hitModifier(hit, attacker, defender, 0.5, distance);
  add({ part: "impacto", kind: "distancia", value: impacto - centre });

  return {
    bruto,
    impacto,
    impactoMin: hitModifier(hit, attacker, defender, 0, distance),
    impactoMax: hitModifier(hit, attacker, defender, ROLL_MAX, distance),
    terms,
    critMultiplier: dmg.critMult,
    weakMultiplier: dmg.weakMult,
  };
}
