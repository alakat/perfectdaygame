/**
 * Fórmulas de combate en dos fases (DEC-006, ANA-004 §3-4), parametrizadas por datos (DEC-005).
 * El daño se calcula en unidades de VIT y se convierte a PV enteros (escala ×100) al aplicarlo (DEC-018).
 */
import type { Attrs, DamageFn, HitFn } from "@perfectday/content";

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

/** Golpe completo con dos tiradas: r1 (impacto) y r2 (crítico/roce). DEC-018 */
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
): StrikeOutcome {
  const hitMod = hitModifier(hit, attacker, defender, r1, distance);
  const base = baseDamage(dmg, strength, attacker, defender, distance);
  const m = damageMultiplier(dmg, r2);
  return {
    hitMod,
    baseDamage: base,
    multiplier: m.multiplier,
    crit: m.crit,
    weak: m.weak,
    damage: toPv(base * hitMod * m.multiplier, scale),
  };
}
