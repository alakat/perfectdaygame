/** Tests golden de las fórmulas de ANA-004 §3-4 y de la iniciativa de ANA-002 §4 (valores a mano). */
import type { Attrs } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  baseDamage,
  damageMultiplier,
  hitModifier,
  initialActivationUt,
  initiativeCost,
  RULES_CORE_VERSION,
  strikeOutcome,
  toPv,
} from "../src";
import { CATALOG, DMG_FIRE_BALL, DMG_HIGH, DMG_SIMPLE, HIT_SIMPLE } from "./fixtures/catalog";

const base = (u: string): Attrs => {
  const d = CATALOG.units[u];
  if (!d) throw new Error(u);
  return d.baseAttrs;
};
const SCALE = 100;

describe("rules-core", () => {
  it("expone una versión semver", () => {
    expect(RULES_CORE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe("TC-102 fórmula de iniciativa (golden ANA-002 §4)", () => {
  it("TC-102 tabla del caso: mover 10 con INI 1/3/5/7, combatir 12 con INI 2, esperar 5 con INI 0", () => {
    expect(initiativeCost(10, 1)).toBe(10);
    expect(initiativeCost(10, 3)).toBe(7);
    expect(initiativeCost(10, 5)).toBe(5);
    expect(initiativeCost(10, 7)).toBe(5);
    expect(initiativeCost(12, 2)).toBe(10);
    expect(initiativeCost(5, 0)).toBe(5);
  });

  it("TC-102 tabla completa de ANA-002 (INI 1..6 × mover/combatir/esperar/hechizo/fallo de carga)", () => {
    const table: Record<number, [number, number, number, number, number]> = {
      1: [10, 12, 5, 8, 22],
      2: [8, 10, 3, 6, 20],
      3: [7, 9, 2, 5, 19],
      4: [6, 8, 2, 4, 18],
      5: [5, 7, 2, 4, 17],
      6: [5, 6, 2, 4, 16],
    };
    for (const [ini, row] of Object.entries(table)) {
      const i = Number(ini);
      expect([10, 12, 5, 8, 22].map((b) => initiativeCost(b, i))).toEqual(row);
    }
    // INI ≥ 11: el fallo de carga ya no baja de base/2 = 11; solo cuenta la parte entera de INI.
    expect(initiativeCost(22, 11)).toBe(11);
    expect(initiativeCost(22, 20)).toBe(11);
    expect(initiativeCost(10, 3.9)).toBe(7);
  });

  it("TC-102 activación inicial trunc(10 − INI): INI 1 → 9, 2 → 8, 3 → 7", () => {
    expect([1, 2, 3].map(initialActivationUt)).toEqual([9, 8, 7]);
    expect(initialActivationUt(2.5)).toBe(7);
  });
});

describe("TC-108 golden ANA-004: impacto, daño, crítico y roce (escala ×100, DEC-018)", () => {
  it("TC-108 caso del TC: ATQ 3 FUE 1 espada 1 contra DEF 3 RES 1, r1 0.6 r2 0.95 → 1.1 · 1 · 2 = 220 PV", () => {
    const att = { ...base("unit.testDummy"), ATQ: 3, FUE: 1 };
    const def = { ...base("unit.testDummy"), DEF: 3, RES: 1 };
    const o = strikeOutcome(HIT_SIMPLE, DMG_SIMPLE, 1, att, def, 0.6, 0.95, SCALE);
    expect(o.hitMod).toBeCloseTo(1.1, 10);
    expect(o.baseDamage).toBe(1);
    expect(o).toMatchObject({ multiplier: 2, crit: true, weak: false, damage: 220 });
  });

  it("TC-108 Soldado → Lancero con SimpleBlade (3): impacto 0.9, bruta 3, daño 270 (crítico 540)", () => {
    const s = base("unit.soldier");
    const l = base("unit.lancer");
    expect(hitModifier(HIT_SIMPLE, s, l, 0.5)).toBeCloseTo(0.9, 10);
    expect(baseDamage(DMG_SIMPLE, 3, s, l)).toBe(3);
    expect(strikeOutcome(HIT_SIMPLE, DMG_SIMPLE, 3, s, l, 0.5, 0.5, SCALE).damage).toBe(270);
    expect(strikeOutcome(HIT_SIMPLE, DMG_SIMPLE, 3, s, l, 0.5, 0.9, SCALE).damage).toBe(540);
  });

  it("TC-108 Arquero → Goliath con SimpleBow (1): impacto 1.2, bruta max(1, 0) = 1, daño 120", () => {
    const a = base("unit.archer");
    const g = base("unit.goliath");
    expect(hitModifier(HIT_SIMPLE, a, g, 0.5)).toBeCloseTo(1.2, 10);
    expect(baseDamage(DMG_SIMPLE, 1, a, g)).toBe(1);
    expect(strikeOutcome(HIT_SIMPLE, DMG_SIMPLE, 1, a, g, 0.5, 0.5, SCALE).damage).toBe(120);
  });

  it("TC-108 variante alta: Goliath → Soldado con Axe (4): bruta 2·2+4−1 = 7, daño 630, crítico ×4 = 2520, roce ×0.1 = 63", () => {
    const g = base("unit.goliath");
    const s = base("unit.soldier");
    expect(baseDamage(DMG_HIGH, 4, g, s)).toBe(7);
    expect(strikeOutcome(HIT_SIMPLE, DMG_HIGH, 4, g, s, 0.5, 0.5, SCALE).damage).toBe(630);
    expect(strikeOutcome(HIT_SIMPLE, DMG_HIGH, 4, g, s, 0.5, 0.95, SCALE)).toMatchObject({
      damage: 2520,
      crit: true,
    });
    expect(strikeOutcome(HIT_SIMPLE, DMG_HIGH, 4, g, s, 0.5, 0.05, SCALE)).toMatchObject({
      damage: 63,
      weak: true,
    });
  });

  it("TC-108 Asesino → Mago con poisonedKnift (3): impacto 1.1, bruta 4, daño 440", () => {
    const a = base("unit.assassin");
    const m = base("unit.magician");
    expect(hitModifier(HIT_SIMPLE, a, m, 0.5)).toBeCloseTo(1.1, 10);
    expect(strikeOutcome(HIT_SIMPLE, DMG_SIMPLE, 3, a, m, 0.5, 0.5, SCALE).damage).toBe(440);
  });

  it("TC-108 roce simple ×0.5 (r2 ≤ 0.1) y umbrales exactos 0.1 / 0.9", () => {
    expect(damageMultiplier(DMG_SIMPLE, 0.1)).toEqual({ multiplier: 0.5, crit: false, weak: true });
    expect(damageMultiplier(DMG_SIMPLE, 0.9)).toEqual({ multiplier: 2, crit: true, weak: false });
    expect(damageMultiplier(DMG_SIMPLE, 0.5)).toEqual({ multiplier: 1, crit: false, weak: false });
    const s = base("unit.soldier");
    const l = base("unit.lancer");
    // 3 · 0.9 · 0.5 = 1.35 → 135 PV
    expect(strikeOutcome(HIT_SIMPLE, DMG_SIMPLE, 3, s, l, 0.5, 0.05, SCALE).damage).toBe(135);
  });

  it("TC-108 el impacto nunca baja de 0.1 y la fuerza bruta nunca de 1", () => {
    const weak = { ...base("unit.testDummy"), ATQ: 0, FUE: 0 };
    const tank = { ...base("unit.testDummy"), DEF: 30, RES: 30 };
    expect(hitModifier(HIT_SIMPLE, weak, tank, 0)).toBe(0.1);
    expect(baseDamage(DMG_SIMPLE, 0, weak, tank)).toBe(1);
    // 1 · 0.1 = 0.1 → 10 PV
    expect(strikeOutcome(HIT_SIMPLE, DMG_SIMPLE, 0, weak, tank, 0, 0.5, SCALE).damage).toBe(10);
  });

  it("TC-108 bola de fuego: AM contra AM menos 1·distancia, con suelo 0", () => {
    const mage = { ...base("unit.testDummy"), AM: 4 };
    const t = { ...base("unit.testDummy"), AM: 1 };
    expect(baseDamage(DMG_FIRE_BALL, 5, mage, t, 0)).toBe(8);
    expect(baseDamage(DMG_FIRE_BALL, 5, mage, t, 3)).toBe(5);
    expect(baseDamage(DMG_FIRE_BALL, 5, mage, t, 20)).toBe(0);
  });

  it("TC-108 redondeo entero al aplicar (DEC-018): 2.2·100 = 220 y no 220.00000000000003", () => {
    expect(2.2 * 100).not.toBe(220);
    expect(toPv(2.2, 100)).toBe(220);
    expect(toPv(1.005, 100)).toBe(101);
    expect(toPv(0.004, 100)).toBe(0);
  });
});
