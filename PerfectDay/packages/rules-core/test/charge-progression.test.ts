/** HU-012 «¡A por ellos!» (DEC-012, BUG-020) y HU-013 progresión por rango (DEC-018, BUG-019). */
import type { Attr } from "@perfectday/content";
import { ATTRS } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { cellKey, createRng, decide, initMatch, reachableCells, rollRankAttrs } from "../src";
import { CATALOG, makeMap } from "./fixtures/catalog";
import { act, adv, first, setup, types, withRolls } from "./helpers";

function chargeScenario() {
  const { state } = setup(
    [{ unitId: "unit.soldier", pos: [0, 0] }],
    [{ unitId: "unit.soldier", pos: [9, 9], attrs: { INI: 0 } }],
  );
  return adv(state).state;
}

describe("HU-012 «¡A por ellos!»", () => {
  it("TC-123 una carga exitosa (0.2 < 0.45) concede movimiento extra con la tirada registrada", () => {
    let state = act(chargeScenario(), { type: "Move", unitId: "A1", to: [3, 0] }).state;
    expect(reachableCells(state, CATALOG, "A1")).toEqual([]);
    const r = act(withRolls(state, [0.2]), { type: "Charge", unitId: "A1" });
    expect(first(r.events, "ChargeAttempted")).toMatchObject({
      attempt: 1,
      probability: 0.45,
      rolls: [0.2],
      success: true,
    });
    state = r.state;
    const cells = reachableCells(state, CATALOG, "A1").map(cellKey).sort();
    expect(cells).toEqual(["2,0", "3,1", "4,0"]);
    const mv = act(state, { type: "Move", unitId: "A1", to: [4, 0] });
    expect(first(mv.events, "UnitMoved")).toMatchObject({ charge: true, utCost: 0 });
    expect(mv.state.active?.turnTime).toBe(10);
  });

  it("TC-123 la probabilidad decrece p_n = p0·decay^(n−1): 0.45, 0.2025, 0.091125", () => {
    let state = withRolls(chargeScenario(), [0.01, 0.01, 0.01]);
    const ps: number[] = [];
    for (let i = 0; i < 3; i++) {
      const r = act(state, { type: "Charge", unitId: "A1" });
      ps.push(first(r.events, "ChargeAttempted").probability);
      state = r.state;
    }
    expect(ps[0]).toBeCloseTo(0.45, 12);
    expect(ps[1]).toBeCloseTo(0.2025, 12);
    expect(ps[2]).toBeCloseTo(0.091125, 12);
    expect(state.active?.chargeSteps).toBe(3);
  });

  it("TC-124 una carga fallida penaliza 22 UT (INI 1) y termina la activación", () => {
    const r = act(withRolls(chargeScenario(), [0.5]), { type: "Charge", unitId: "A1" });
    expect(types(r.events)).toEqual(["ChargeAttempted", "ActivationEnded"]);
    expect(first(r.events, "ChargeAttempted").success).toBe(false);
    expect(first(r.events, "ActivationEnded")).toMatchObject({ turnTime: 22, nextUt: 9 + 22 });
    expect(r.state.active).toBeNull();
  });

  it("TC-124 tras 3 éxitos seguidos un cuarto intento se rechaza con MAX_INTENTOS", () => {
    let state = withRolls(chargeScenario(), [0.01, 0.01, 0.01, 0.01]);
    for (let i = 0; i < 3; i++) state = act(state, { type: "Charge", unitId: "A1" }).state;
    const before = structuredClone(state);
    expect(decide(state, { type: "Charge", unitId: "A1" }, CATALOG)).toMatchObject({
      ok: false,
      reason: "MAX_INTENTOS",
    });
    expect(state).toEqual(before);
  });

  it("TC-124 los intentos se reinician en cada activación", () => {
    let state = withRolls(chargeScenario(), [0.01, 0.01, 0.01]);
    for (let i = 0; i < 3; i++) state = act(state, { type: "Charge", unitId: "A1" }).state;
    state = act(state, { type: "EndActivation", unitId: "A1" }).state;
    state = adv(state).state; // B1 (INI 0 → 10)
    state = act(state, { type: "Wait", unitId: "B1" }).state;
    state = adv(state).state;
    expect(state.active).toMatchObject({ unitId: "A1", chargeTries: 0 });
  });
});

describe("HU-013 progresión por rango", () => {
  it("TC-125 un capitán arquero recibe 9 puntos repartidos según su clase, reproducible con semilla 7", () => {
    const a = rollRankAttrs(CATALOG, "unit.archer", 4, createRng(7));
    const b = rollRankAttrs(CATALOG, "unit.archer", 4, createRng(7));
    expect(b).toEqual(a);
    expect(a.rolls).toHaveLength(9);
    const added = Object.values(a.added).reduce((s, n) => s + n, 0);
    expect(added).toBe(9);
    const baseAttrs = CATALOG.units["unit.archer"]?.baseAttrs;
    if (!baseAttrs) throw new Error();
    for (const k of ATTRS) expect(a.attrs[k]).toBe(baseAttrs[k] + (a.added[k] ?? 0));
  });

  it("TC-125 el reparto es coherente con los pesos de la clase (frecuencias en 20 000 puntos)", () => {
    const counts: Record<string, number> = {};
    let rng = createRng(7);
    for (let i = 0; i < 2000; i++) {
      const r = rollRankAttrs(CATALOG, "unit.archer", 1, rng); // 3 puntos por tirada
      rng = r.rng;
      for (const [k, n] of Object.entries(r.added)) counts[k] = (counts[k] ?? 0) + n;
    }
    const total = 6000;
    const w = CATALOG.classes["class.archer"]?.growthWeights;
    if (!w) throw new Error();
    for (const k of ATTRS as readonly Attr[]) {
      expect(Math.abs((counts[k] ?? 0) / total - w[k])).toBeLessThan(0.02);
    }
  });

  it("TC-125 initMatch reparte los puntos de rango con la semilla y los registra en el evento", () => {
    const run = () =>
      initMatch(
        CATALOG,
        makeMap(6, 6),
        [
          { side: "A", units: [{ unitId: "unit.archer", rank: 4, pos: [0, 0] }] },
          { side: "B", units: [{ unitId: "unit.magician", rank: 6, pos: [5, 5] }] },
        ],
        7,
      );
    const r1 = run();
    const r2 = run();
    expect(r2).toEqual(r1);
    const deployed = r1.events.filter((e) => e.type === "UnitDeployed");
    expect(deployed.map((e) => ("rolls" in e ? e.rolls.length : 0))).toEqual([9, 17]);
    expect(r1.state.units.A1?.attrs).toEqual(
      rollRankAttrs(CATALOG, "unit.archer", 4, createRng(7)).attrs,
    );
  });

  it("TC-125 [error] un rango o una unidad inexistentes se rechazan al crear la partida", () => {
    const bad =
      (rank: number, unitId = "unit.archer") =>
      () =>
        initMatch(
          CATALOG,
          makeMap(4, 4),
          [
            { side: "A", units: [{ unitId, rank, pos: [0, 0] }] },
            { side: "B", units: [{ unitId: "unit.soldier", rank: 1, pos: [3, 3] }] },
          ],
          1,
        );
    expect(bad(9)).toThrow(/RANGO_INEXISTENTE|9/);
    expect(bad(1, "unit.nope")).toThrow(/unit\.nope/);
  });
});
