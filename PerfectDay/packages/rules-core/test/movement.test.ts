/** HU-004 mover una unidad (DEC-014, DEC-015). */
import { describe, expect, it } from "vitest";
import { cellKey, decide, movementReach, reachableCells } from "../src";
import { CATALOG, makeMap } from "./fixtures/catalog";
import { act, adv, first, setup } from "./helpers";

function scenario() {
  // Mapa 5×5 con roca en (2,1); unidad MOV 3 en (0,0); otra unidad en (0,2).
  const map = makeMap(5, 5, [[2, 1, "terrain.rock"]]);
  const { state } = setup(
    [{ unitId: "unit.soldier", pos: [0, 0] }],
    [{ unitId: "unit.soldier", pos: [0, 2] }],
    { map },
  );
  return adv(state).state;
}

describe("HU-004 movimiento", () => {
  it("TC-106 una unidad se mueve a una casilla alcanzable y la ruta viaja en el evento con coste fijo", () => {
    const state = scenario();
    expect(state.active?.unitId).toBe("A1");
    const keys = new Set(reachableCells(state, CATALOG, "A1").map(cellKey));
    expect(keys.has("2,0")).toBe(true);
    expect(keys.has("1,2")).toBe(true); // rodea a la otra unidad por (1,1)
    expect(keys.has("0,2")).toBe(false); // ocupada
    expect(keys.has("0,3")).toBe(false); // no se atraviesa la casilla ocupada: 4 > 3 rodeando
    expect(keys.has("2,1")).toBe(false); // roca: 2 + 3 = 5 > 3
    expect(keys.has("3,1")).toBe(false); // tras la roca, 4 > 3
    expect(keys.has("0,0")).toBe(false); // el origen no cuenta
    const r = act(state, { type: "Move", unitId: "A1", to: [2, 0] });
    expect(first(r.events, "UnitMoved")).toMatchObject({
      path: [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      utCost: 10, // INI 1, coste fijo (DEC-015)
      charge: false,
    });
    expect(r.state.units.A1?.pos).toEqual([2, 0]);
    expect(r.state.active?.turnTime).toBe(10);
  });

  it("TC-106 el coste en UT no depende de la distancia y se puede atacar después de mover", () => {
    const state = scenario();
    const near = act(state, { type: "Move", unitId: "A1", to: [1, 0] });
    const far = act(state, { type: "Move", unitId: "A1", to: [3, 0] });
    expect(first(near.events, "UnitMoved").utCost).toBe(first(far.events, "UnitMoved").utCost);
    const atk = decide(
      act(state, { type: "Move", unitId: "A1", to: [0, 1] }).state,
      { type: "Attack", unitId: "A1", actionId: "weapon.simpleBlade", target: [0, 2] },
      CATALOG,
    );
    expect(atk.ok).toBe(true);
  });

  it("TC-106 terreno intransitable (agua) no se puede ocupar ni atravesar", () => {
    const map = makeMap(5, 1, [[1, 0, "terrain.water"]]);
    const { state: s0 } = setup(
      [{ unitId: "unit.soldier", pos: [0, 0] }],
      [{ unitId: "unit.soldier", pos: [4, 0] }],
      { map },
    );
    const s = adv(s0).state;
    const u = s.units.A1;
    if (!u) throw new Error();
    expect(movementReach(s, CATALOG, u)).toEqual([]);
  });

  it("TC-107 mover a una casilla ocupada, no alcanzable o fuera del campo se rechaza sin cambiar el estado", () => {
    const state = scenario();
    const before = structuredClone(state);
    const codes = (
      [
        [0, 2],
        [4, 4],
        [9, 9],
      ] as const
    ).map((to) => {
      const r = decide(state, { type: "Move", unitId: "A1", to }, CATALOG);
      return r.ok ? "ok" : r.reason;
    });
    expect(codes).toEqual(["CASILLA_OCUPADA", "NO_ALCANZABLE", "FUERA_DEL_CAMPO"]);
    expect(new Set(codes).size).toBe(3);
    expect(state).toEqual(before);
  });

  it("TC-107 un segundo movimiento en la misma activación se rechaza", () => {
    const state = act(scenario(), { type: "Move", unitId: "A1", to: [1, 0] }).state;
    const r = decide(state, { type: "Move", unitId: "A1", to: [2, 0] }, CATALOG);
    expect(r).toMatchObject({ ok: false, reason: "NO_ALCANZABLE" });
  });
});
