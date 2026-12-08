/** HU-008 apoyos posicionales y HU-009 estados alterados (DEC-007). */
import { describe, expect, it } from "vitest";
import type { DomainEvent, MatchState } from "../src";
import { applyAll, aurasAt, effectiveAttrs, movementReach } from "../src";
import { applyStateTo, newCtx } from "../src/engine";
import { CATALOG } from "./fixtures/catalog";
import { act, adv, first, only, setup, startTurn, withRolls } from "./helpers";

function bannerScenario() {
  // Atacante ATQ 4 en (5,5); dos portadores con +1 ATQ (cuadrado radio 1) en (4,4) y (6,4).
  const { state } = setup(
    [
      { unitId: "unit.testDummy", pos: [5, 5], attrs: { ATQ: 4, VIT: 10 } },
      { unitId: "unit.testBanner", pos: [4, 4], attrs: { INI: 0 } },
      { unitId: "unit.testBanner", pos: [6, 4], attrs: { INI: 0 } },
    ],
    [{ unitId: "unit.testDummy", pos: [5, 6], attrs: { INI: 0, VIT: 50 } }],
  );
  return state;
}

function attackAtq(state: MatchState): number {
  const s = withRolls(startTurn(state, "A1", state.time + 1), [0.5, 0.5]);
  const r = act(s, {
    type: "Attack",
    unitId: "A1",
    actionId: "weapon.simpleBlade",
    target: [5, 6],
  });
  return first(r.events, "AttackResolved").attacker.ATQ;
}

function stateAt(state: MatchState, fn: (ctx: ReturnType<typeof newCtx>) => void): MatchState {
  const ctx = newCtx(state, CATALOG);
  fn(ctx);
  return applyAll(state, ctx.events);
}

describe("HU-008 apoyos", () => {
  it("TC-115 dos auras de apoyo se acumulan en el combate de un aliado: ATQ efectivo 6, base 4", () => {
    const state = bannerScenario();
    expect(attackAtq(state)).toBe(6);
    expect(state.units.A1?.attrs.ATQ).toBe(4);
    const s = withRolls(startTurn(state, "A1", 1), [0.5, 0.5]);
    const after = act(s, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [5, 6],
    }).state;
    expect(after.units.A1?.attrs.ATQ).toBe(4);
  });

  it("TC-115 un aura nunca beneficia al bando rival ni a su propio portador", () => {
    const state = bannerScenario();
    expect(aurasAt(state, CATALOG, [5, 5], "B", "attack")).toHaveLength(0);
    expect(aurasAt(state, CATALOG, [4, 4], "A", "attack", "A2")).toHaveLength(0);
    expect(aurasAt(state, CATALOG, [5, 5], "A", "defense")).toHaveLength(0);
  });

  it("TC-116 el aura se retira al moverse o morir su portador: ATQ efectivo 5 y después 4", () => {
    let state = bannerScenario();
    state = startTurn(state, "A2", 1);
    state = act(state, { type: "Move", unitId: "A2", to: [1, 4] }).state;
    state = act(state, { type: "EndActivation", unitId: "A2" }).state;
    expect(attackAtq(state)).toBe(5);
    expect(aurasAt(state, CATALOG, [5, 5], "A", "attack").map((a) => a.providerId)).toEqual(["A3"]);
    const died: DomainEvent = { type: "UnitDied", unitId: "A3", cause: "test", purged: [] };
    state = applyAll(state, [died]);
    expect(attackAtq(state)).toBe(4);
    for (const cell of [
      [4, 4],
      [5, 5],
      [6, 5],
      [5, 4],
    ] as const) {
      expect(aurasAt(state, CATALOG, cell, "A", "attack")).toEqual([]);
    }
  });
});

describe("HU-009 estados alterados", () => {
  it("TC-117 el veneno hace 30 PV en UT 10, 20 y 30 y expira en UT 30 (total 90)", () => {
    let { state } = setup(
      [{ unitId: "unit.testDummy", pos: [0, 0] }],
      [{ unitId: "unit.testDummy", pos: [9, 9], attrs: { VIT: 3 } }],
    );
    expect(state.time).toBe(0);
    state = stateAt(state, (ctx) => applyStateTo(ctx, "B1", "state.poisoned"));
    const all: DomainEvent[] = [];
    while (state.time <= 40 && state.status === "playing") {
      const r = adv(state);
      all.push(...r.events);
      state = r.state;
      const a = state.active;
      if (a) state = act(state, { type: "Wait", unitId: a.unitId }).state;
    }
    const ticks = only(all, "StateTicked");
    expect(ticks.map((t) => [t.ut, t.damageDelta])).toEqual([
      [10, 30],
      [20, 30],
      [30, 30],
    ]);
    // A-08: el efecto periódico y el fin del estado nombran el estado.
    expect(ticks.every((t) => t.stateId === "state.poisoned")).toBe(true);
    const cleared = first(all, "StateCleared");
    expect(cleared.ut).toBe(30);
    expect(cleared.stateId).toBe("state.poisoned");
    const order = all.filter((e) => e.type === "StateTicked" || e.type === "StateCleared");
    expect(order.at(-1)?.type).toBe("StateCleared");
    expect(state.units.B1?.damage).toBe(90);
    expect(state.units.B1?.states).toEqual([]);
  });

  it("TC-117 un arma con estado lo aplica al impactar si el defensor sigue vivo", () => {
    let { state } = setup(
      [{ unitId: "unit.assassin", pos: [0, 0] }],
      [{ unitId: "unit.testDummy", pos: [1, 0], attrs: { VIT: 10, INI: 0 } }],
    );
    state = withRolls(adv(state).state, [0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.poisonedKnife",
      target: [1, 0],
    });
    expect(first(r.events, "StateApplied")).toMatchObject({
      targetId: "B1",
      stateId: "state.poisoned",
      endsAt: 7 + 30,
      firstTickUt: 7 + 10,
    });
  });

  it("TC-118 parálisis no deja MOV negativo ni comparte instancia entre víctimas; reaplicar no alarga", () => {
    let { state } = setup(
      [{ unitId: "unit.testDummy", pos: [0, 0], attrs: { MOV: 2 } }],
      [{ unitId: "unit.testDummy", pos: [5, 5], attrs: { MOV: 4 } }],
    );
    state = stateAt(state, (ctx) => {
      applyStateTo(ctx, "A1", "state.paralyzed");
      applyStateTo(ctx, "B1", "state.paralyzed");
    });
    const a1 = state.units.A1;
    const b1 = state.units.B1;
    if (!a1 || !b1) throw new Error();
    expect(effectiveAttrs(state, CATALOG, a1).MOV).toBe(0);
    expect(effectiveAttrs(state, CATALOG, b1).MOV).toBe(1);
    expect(movementReach(state, CATALOG, a1)).toEqual([]);
    const i1 = a1.states[0]?.instanceId;
    const i2 = b1.states[0]?.instanceId;
    expect(i1).toBeDefined();
    expect(i1).not.toBe(i2);
    expect(a1.attrs.MOV).toBe(2); // base intacta
    // Reaplicar en UT 5 sustituye la instancia: una sola, que termina en 25 (≤ 20 UT de duración).
    state = stateAt({ ...state, time: 5 }, (ctx) => applyStateTo(ctx, "A1", "state.paralyzed"));
    const again = state.units.A1?.states ?? [];
    expect(again).toHaveLength(1);
    expect(again[0]?.endsAt).toBe(25);
    expect(again[0]?.instanceId).not.toBe(i1);
    const clears = state.stack.filter((a) => a.kind === "stateClear" && a.unitId === "A1");
    expect(clears.map((c) => c.ut)).toEqual([25]);
    // La parálisis de B1 no se ve afectada.
    expect(state.units.B1?.states.map((s) => s.instanceId)).toEqual([i2]);
  });
});
