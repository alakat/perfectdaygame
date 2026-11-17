/** HU-010 hechizos (DEC-007: PM, área centrada en el objetivo) y HU-011 aniquilación. */
import { describe, expect, it } from "vitest";
import { SpellSchema } from "@perfectday/content";
import { advance, castCost, compareAccidents, decide, initiativeCost } from "../src";
import { applyStateTo, newCtx } from "../src/engine";
import { CATALOG } from "./fixtures/catalog";
import { act, adv, first, only, patchUnit, setup, types, withRolls } from "./helpers";

function mageScenario() {
  // Mago AM 3 (300 PM) en (4,1); centro del área (4,4) vacío; enemigos AM 1 en (4,3) y (4,5).
  const { state } = setup(
    [{ unitId: "unit.testMage", pos: [4, 1] }],
    [
      { unitId: "unit.testDummy", pos: [4, 3], attrs: { INI: 0 } },
      { unitId: "unit.testDummy", pos: [4, 5], attrs: { INI: 0 } },
      { unitId: "unit.testDummy", pos: [8, 8], attrs: { INI: 0 } },
    ],
  );
  return adv(state).state;
}

describe("HU-010 hechizos", () => {
  it("TC-119 un hechizo de daño descuenta PM y daña el área centrada en el objetivo", () => {
    const state = withRolls(mageScenario(), [0.9, 0.5, 0.5, 0.5, 0.5]);
    expect(state.units.A1?.pm).toBe(300);
    const r = act(state, { type: "Cast", unitId: "A1", spellId: "spell.testBolt", target: [4, 4] });
    expect(first(r.events, "SpellCast")).toMatchObject({
      pmCost: 100,
      rolls: [0.9],
      affected: ["B1", "B2"],
    });
    // max(AM 3 − AM 1, 1) = 2 · impacto 1.0 = 2 → 200 PV a cada uno.
    expect(
      only(r.events, "SpellEffectResolved").map((e) => [e.targetId, e.damageDelta, e.rolls]),
    ).toEqual([
      ["B1", 200, [0.5, 0.5]],
      ["B2", 200, [0.5, 0.5]],
    ]);
    expect(r.state.units.A1?.pm).toBe(200);
    expect(r.state.units.B3?.damage).toBe(0);
    expect(first(r.events, "ActivationEnded").turnTime).toBe(8);
  });

  it("TC-119 curación: resta daño sin bajar de 0", () => {
    let { state } = setup(
      [
        { unitId: "unit.druid", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [4, 5], attrs: { INI: 0 } },
      ],
      [{ unitId: "unit.soldier", pos: [9, 9], attrs: { INI: 0 } }],
    );
    state = withRolls(patchUnit(adv(state).state, "A2", { damage: 150 }), [0.5]);
    const r = act(state, { type: "Cast", unitId: "A1", spellId: "spell.cura", target: [4, 5] });
    // Druida AM 2: cura 200, pero solo había 150 de daño.
    expect(first(r.events, "SpellEffectResolved").damageDelta).toBe(-150);
    expect(r.state.units.A2?.damage).toBe(0);
  });

  it("TC-119 castUt por hechizo (ESP-006 T4.4): el lanzamiento cuesta spell.castUt con la fórmula de iniciativa", () => {
    // spell.testBolt sin castUt → rules.costs.cast (8); con castUt 14 → initiativeCost(14, INI).
    const bolt = CATALOG.spells["spell.testBolt"];
    if (!bolt) throw new Error("falta spell.testBolt");
    const slow = {
      ...CATALOG,
      spells: { ...CATALOG.spells, "spell.testBolt": { ...bolt, castUt: 14 } },
    };
    const state = withRolls(mageScenario(), [0.9, 0.5, 0.5, 0.5, 0.5]);
    const caster = state.units.A1;
    if (!caster) throw new Error("falta A1");
    const ini = CATALOG.units[caster.unitId]?.baseAttrs.INI ?? 0;
    expect(castCost(state, CATALOG, caster, bolt)).toBe(initiativeCost(8, ini));
    expect(castCost(state, slow, caster, { ...bolt, castUt: 14 })).toBe(initiativeCost(14, ini));
    const r = decide(
      state,
      { type: "Cast", unitId: "A1", spellId: "spell.testBolt", target: [4, 4] },
      slow,
    );
    if (!r.ok) throw new Error(r.reason);
    expect(r.events.find((e) => e.type === "ActivationEnded")).toMatchObject({
      turnTime: initiativeCost(14, ini),
    });
    expect(initiativeCost(14, ini)).not.toBe(initiativeCost(8, ini));
  });

  it("TC-120 castUt fuera de 1..30 no pasa el esquema del hechizo (camino de error)", () => {
    const base = {
      name: "X",
      pmCost: 10,
      failChance: 0,
      reach: { kind: "cross", min: 1, max: 1 },
      effect: { kind: "none" },
      failEffect: { kind: "none" },
    };
    expect(SpellSchema.safeParse({ ...base, castUt: 0 }).success).toBe(false);
    expect(SpellSchema.safeParse({ ...base, castUt: 31 }).success).toBe(false);
    expect(SpellSchema.safeParse({ ...base, castUt: 30 }).success).toBe(true);
  });

  it("TC-120 lanzar sin PM suficientes se rechaza sin cambios", () => {
    const state = patchUnit(mageScenario(), "A1", { pm: 50 });
    const before = structuredClone(state);
    const r = decide(
      state,
      { type: "Cast", unitId: "A1", spellId: "spell.testBolt", target: [4, 4] },
      CATALOG,
    );
    expect(r).toMatchObject({ ok: false, reason: "PM_INSUFICIENTES" });
    expect(state).toEqual(before);
  });

  it("TC-120 un fallo (0.05 < 0.1) aplica su efecto de fallo, gasta los PM y la pila sigue avanzando", () => {
    const state = withRolls(mageScenario(), [0.05]);
    const r = act(state, { type: "Cast", unitId: "A1", spellId: "spell.testBolt", target: [4, 4] });
    expect(types(r.events)).toEqual(["SpellFailed", "SpellEffectResolved", "ActivationEnded"]);
    // Efecto de fallo: 0.1 · AM 3 = 0.3 → 30 PV al lanzador.
    expect(first(r.events, "SpellEffectResolved")).toMatchObject({
      targetId: "A1",
      failure: true,
      damageDelta: 30,
    });
    expect(r.state.units.A1).toMatchObject({ pm: 200, damage: 30 });
    expect(r.state.units.B1?.damage).toBe(0);
    expect(first(advance(r.state, CATALOG), "ActivationStarted")).toBeDefined();
  });

  it("TC-120 un fallo con efecto «muerte» mata al lanzador y la partida continúa o termina con evento", () => {
    let { state } = setup(
      [
        { unitId: "unit.testMage", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [0, 0], attrs: { INI: 0 } },
      ],
      [{ unitId: "unit.testDummy", pos: [4, 5], attrs: { INI: 0 } }],
    );
    state = withRolls(adv(state).state, [0.2]);
    const r = act(state, { type: "Cast", unitId: "A1", spellId: "spell.testDoom", target: [4, 5] });
    expect(types(r.events)).toEqual(["SpellFailed", "SpellEffectResolved", "UnitDied"]);
    expect(r.state.active).toBeNull();
    expect(r.state.status).toBe("playing");
    expect(first(advance(r.state, CATALOG), "ActivationStarted")).toBeDefined();
  });

  it("TC-120 un hechizo fuera de alcance o que la unidad no tiene se rechaza", () => {
    const state = mageScenario();
    const far = decide(
      state,
      { type: "Cast", unitId: "A1", spellId: "spell.testBolt", target: [9, 9] },
      CATALOG,
    );
    const foreign = decide(
      state,
      { type: "Cast", unitId: "A1", spellId: "spell.cura", target: [4, 2] },
      CATALOG,
    );
    expect(far).toMatchObject({ ok: false, reason: "FUERA_DE_ALCANCE" });
    expect(foreign).toMatchObject({ ok: false, reason: "ACCION_INVALIDA" });
  });
});

describe("HU-011 aniquilación", () => {
  it("TC-121 matar la última unidad rival termina la partida por aniquilación", () => {
    let { state } = setup(
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.testDummy", pos: [4, 5], attrs: { INI: 0 } }],
    );
    state = adv(state).state;
    const b1 = state.units.B1;
    if (!b1) throw new Error();
    state = withRolls(patchUnit(state, "B1", { damage: b1.maxPv - 10 }), [0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [4, 5],
    });
    expect(types(r.events)).toEqual(["AttackResolved", "UnitDied", "MatchEnded"]);
    expect(first(r.events, "MatchEnded")).toEqual({
      type: "MatchEnded",
      winner: "A",
      reason: "aniquilacion",
    });
    expect(r.state).toMatchObject({ status: "ended", winner: "A", active: null });
  });

  it("TC-122 [núcleo] la última unidad muere por un tick de veneno: fin de partida y se rechazan las intenciones", () => {
    let { state } = setup(
      [{ unitId: "unit.soldier", pos: [0, 0] }],
      [{ unitId: "unit.testDummy", pos: [9, 9], attrs: { INI: 0 } }],
    );
    const b1 = state.units.B1;
    if (!b1) throw new Error();
    state = patchUnit(state, "B1", { damage: b1.maxPv - 5 });
    // La activación de B1 pasa a UT 15 para que el tick de UT 10 llegue antes.
    state = {
      ...state,
      stack: state.stack
        .map((a) => (a.unitId === "B1" ? { ...a, ut: 15 } : a))
        .sort(compareAccidents),
    };
    const ctx = newCtx(state, CATALOG);
    applyStateTo(ctx, "B1", "state.poisoned");
    state = ctx.state;
    // A1 se activa en 9 y espera; el tick de UT 10 mata a B1 antes de su activación.
    state = adv(state).state;
    state = act(state, { type: "Wait", unitId: "A1" }).state;
    const r = adv(state);
    expect(types(r.events)).toEqual(["StateTicked", "UnitDied", "MatchEnded"]);
    expect(first(r.events, "MatchEnded").winner).toBe("A");
    const after = decide(r.state, { type: "Move", unitId: "A1", to: [1, 0] }, CATALOG);
    expect(after).toMatchObject({ ok: false, reason: "PARTIDA_TERMINADA" });
    expect(advance(r.state, CATALOG)).toEqual([]);
  });

  it("TC-122 [núcleo] si la última muerte llega en un contraataque, la partida termina igual", () => {
    let { state } = setup(
      [{ unitId: "unit.testDummy", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5], attrs: { INI: 0, VIT: 10 } }],
    );
    state = adv(state).state;
    state = withRolls(patchUnit(state, "A1", { damage: 290 }), [0.5, 0.5, 0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [4, 5],
    });
    expect(types(r.events)).toEqual([
      "AttackResolved",
      "CounterAttackResolved",
      "UnitDied",
      "MatchEnded",
    ]);
    expect(first(r.events, "MatchEnded").winner).toBe("B");
  });
});
