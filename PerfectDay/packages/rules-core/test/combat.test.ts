/** HU-005 atacar, HU-006 contraataque, HU-007 ataques preparados (DEC-006, DEC-014, DEC-018). */
import { describe, expect, it } from "vitest";
import { cellKey, decide, inShape, shapeCells } from "../src";
import { CATALOG, makeMap, SHAPES } from "./fixtures/catalog";
import { act, adv, first, only, patchUnit, setup, startTurn, types, withRolls } from "./helpers";

describe("HU-005 atacar a una unidad enemiga", () => {
  it("TC-108 un ataque dentro de alcance aplica impacto y daño golden: 220 PV con crítico, defensor a 80 PV", () => {
    let { state } = setup(
      [{ unitId: "unit.testDummy", pos: [4, 4], attrs: { ATQ: 3, FUE: 1 } }],
      [{ unitId: "unit.testDummy", pos: [4, 5], attrs: { DEF: 3, RES: 1, VIT: 3 } }],
    );
    state = withRolls(adv(state).state, [0.6, 0.95]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.testSword",
      target: [4, 5],
    });
    const e = first(r.events, "AttackResolved");
    expect(e.hitMod).toBeCloseTo(1.1, 10);
    expect(e).toMatchObject({
      attackerId: "A1",
      defenderId: "B1",
      rolls: [0.6, 0.95],
      baseDamage: 1,
      multiplier: 2,
      crit: true,
      weak: false,
      damage: 220,
      defenderPv: 80,
    });
    expect(r.state.units.B1).toMatchObject({ damage: 220, maxPv: 300, alive: true });
    expect(types(r.events)).toEqual(["AttackResolved", "ActivationEnded"]);
    expect(first(r.events, "ActivationEnded").turnTime).toBe(12); // atacar cierra la activación
  });

  it("TC-108 un ataque con roce lo informa en el evento (weak) y redondea a entero", () => {
    let { state } = setup(
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.lancer", pos: [4, 5], attrs: { VIT: 10, INI: 0 } }],
    );
    state = withRolls(adv(state).state, [0.5, 0.05, 0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [4, 5],
    });
    // Soldado ATQ 2 FUE 1 hoja 3 contra Lancero DEF 3 RES 1: 3 · 0.9 · 0.5 = 1.35 → 135
    expect(first(r.events, "AttackResolved")).toMatchObject({
      weak: true,
      crit: false,
      damage: 135,
    });
  });

  it("TC-109 las formas originales se reproducen con primitivas: 4, 8 y 16 casillas sin divergencias", () => {
    const map = makeMap(11, 11);
    const c = [5, 5] as const;
    for (const [shape, n] of [
      [SHAPES.close, 4],
      [SHAPES.spear, 8],
      [SHAPES.bow, 16],
    ] as const) {
      const listed = new Set(shapeCells(shape, c, map).map(cellKey));
      expect(listed.size).toBe(n);
      for (let y = 0; y < 11; y++) {
        for (let x = 0; x < 11; x++) {
          expect(inShape(shape, c, [x, y], map)).toBe(listed.has(`${x},${y}`));
        }
      }
    }
    // Lanza: cruz de radio 2, nunca la franja del bug original (BUG-005).
    expect(inShape(SHAPES.spear, c, [7, 5], map)).toBe(true);
    expect(inShape(SHAPES.spear, c, [6, 9], map)).toBe(false);
    // Arco: sin las diagonales (±1, ±1).
    expect(inShape(SHAPES.bow, c, [6, 6], map)).toBe(false);
    expect(inShape(SHAPES.bow, c, [4, 4], map)).toBe(false);
    expect(inShape(SHAPES.bow, c, [7, 6], map)).toBe(true);
  });

  it("TC-109 la validación de decide() acepta exactamente las casillas listadas del arco", () => {
    let { state } = setup(
      [{ unitId: "unit.archer", pos: [5, 5] }],
      [
        { unitId: "unit.testDummy", pos: [5, 7], attrs: { INI: 0 } },
        { unitId: "unit.testDummy", pos: [6, 6], attrs: { INI: 0 } },
      ],
      { map: makeMap(11, 11) },
    );
    state = adv(state).state;
    const atk = (t: readonly [number, number]) =>
      decide(
        state,
        { type: "Attack", unitId: "A1", actionId: "weapon.simpleBow", target: t },
        CATALOG,
      );
    expect(atk([5, 7]).ok).toBe(true);
    expect(atk([6, 6])).toMatchObject({ ok: false, reason: "FUERA_DE_ALCANCE" });
  });

  it("TC-110 atacar fuera de alcance o a un aliado se rechaza sin eventos ni consumo de UT", () => {
    let { state } = setup(
      [
        { unitId: "unit.archer", pos: [5, 5] },
        { unitId: "unit.soldier", pos: [5, 7], attrs: { INI: 0 } },
      ],
      [{ unitId: "unit.testDummy", pos: [5, 6], attrs: { INI: 0 } }],
    );
    state = adv(state).state;
    expect(state.active?.unitId).toBe("A1");
    const before = structuredClone(state);
    const enemy = decide(
      state,
      { type: "Attack", unitId: "A1", actionId: "weapon.simpleBow", target: [5, 6] },
      CATALOG,
    );
    const ally = decide(
      state,
      { type: "Attack", unitId: "A1", actionId: "weapon.simpleBow", target: [5, 7] },
      CATALOG,
    );
    expect(enemy).toMatchObject({ ok: false, reason: "FUERA_DE_ALCANCE" });
    expect(ally).toMatchObject({ ok: false, reason: "OBJETIVO_INVALIDO" });
    expect(state).toEqual(before);
    expect(state.active?.turnTime).toBe(0);
  });

  it("TC-110 atacar con un arma que la unidad no tiene, o a una casilla vacía, se rechaza", () => {
    let { state } = setup(
      [{ unitId: "unit.soldier", pos: [5, 5] }],
      [{ unitId: "unit.testDummy", pos: [5, 6], attrs: { INI: 0 } }],
    );
    state = adv(state).state;
    const r1 = decide(
      state,
      { type: "Attack", unitId: "A1", actionId: "weapon.axe", target: [5, 6] },
      CATALOG,
    );
    const r2 = decide(
      state,
      { type: "Attack", unitId: "A1", actionId: "weapon.simpleBlade", target: [4, 5] },
      CATALOG,
    );
    expect(r1).toMatchObject({ ok: false, reason: "ACCION_INVALIDA" });
    expect(r2).toMatchObject({ ok: false, reason: "OBJETIVO_INVALIDO" });
  });

  it("TC-108 un arma de área golpea la casilla objetivo y su área centrada en ella, sin contraataque", () => {
    let { state } = setup(
      [{ unitId: "unit.testDummy", pos: [0, 0] }],
      [
        { unitId: "unit.soldier", pos: [3, 0], attrs: { INI: 0, VIT: 9 } },
        { unitId: "unit.soldier", pos: [3, 1], attrs: { INI: 0, VIT: 9 } },
        { unitId: "unit.soldier", pos: [5, 5], attrs: { INI: 0, VIT: 9 } },
      ],
    );
    state = withRolls(adv(state).state, [0.5, 0.5, 0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.testBlast",
      target: [3, 0],
    });
    expect(only(r.events, "AttackResolved").map((e) => [e.defenderId, e.multi])).toEqual([
      ["B1", true],
      ["B2", true],
    ]);
    expect(only(r.events, "CounterAttackResolved")).toHaveLength(0);
  });
});

describe("HU-006 contraataque", () => {
  it("TC-111 un defensor vivo con alcance contraataca una vez con sus propias tiradas", () => {
    let { state } = setup(
      [{ unitId: "unit.soldier", pos: [4, 4], attrs: { VIT: 10 } }],
      [{ unitId: "unit.soldier", pos: [4, 5], attrs: { VIT: 10, INI: 0 } }],
    );
    state = withRolls(adv(state).state, [0.5, 0.5, 0.7, 0.3]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [4, 5],
    });
    expect(types(r.events)).toEqual(["AttackResolved", "CounterAttackResolved", "ActivationEnded"]);
    const atk = first(r.events, "AttackResolved");
    const ctr = first(r.events, "CounterAttackResolved");
    expect(atk).toMatchObject({
      attackerId: "A1",
      defenderId: "B1",
      rolls: [0.5, 0.5],
      damage: 300,
    });
    // 1 + 0.1·0 + (0.7 − 0.5) = 1.2 · 3 = 3.6 → 360
    expect(ctr).toMatchObject({
      attackerId: "B1",
      defenderId: "A1",
      rolls: [0.7, 0.3],
      damage: 360,
    });
    expect(r.state.units.A1?.damage).toBe(360);
  });

  it("TC-112 no hay contraataque si el arma de contraataque no alcanza (daga contra arco a distancia 3)", () => {
    let { state } = setup(
      [{ unitId: "unit.archer", pos: [0, 0] }],
      [{ unitId: "unit.lancer", pos: [3, 0], attrs: { INI: 0, VIT: 10 } }],
    );
    state = withRolls(adv(state).state, [0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBow",
      target: [3, 0],
    });
    expect(types(r.events)).toEqual(["AttackResolved", "ActivationEnded"]);
  });

  it("TC-112 no hay contraataque con el defensor muerto: solo AtaqueResuelto y UnidadMuerta", () => {
    let { state } = setup(
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [
        { unitId: "unit.lancer", pos: [4, 5], attrs: { INI: 0 } },
        { unitId: "unit.lancer", pos: [9, 9], attrs: { INI: 0 } },
      ],
    );
    state = withRolls(patchUnit(adv(state).state, "B1", { damage: 150 }), [0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [4, 5],
    });
    expect(types(r.events)).toEqual(["AttackResolved", "UnitDied", "ActivationEnded"]);
    expect(only(r.events, "CounterAttackResolved")).toHaveLength(0);
  });

  it("TC-112 un contraataque nunca encadena otro aunque el atacante tenga arma de contraataque", () => {
    let { state } = setup(
      [{ unitId: "unit.lancer", pos: [4, 4], attrs: { VIT: 10 } }],
      [{ unitId: "unit.soldier", pos: [4, 5], attrs: { INI: 0, VIT: 10 } }],
    );
    state = withRolls(adv(state).state, [0.5, 0.5, 0.5, 0.5]);
    const r = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.spear",
      target: [4, 5],
    });
    expect(only(r.events, "AttackResolved")).toHaveLength(1);
    expect(only(r.events, "CounterAttackResolved")).toHaveLength(1);
  });
});

describe("HU-007 ataques preparados", () => {
  function prepared() {
    // Goliat con hacha de preparación 6 UT, adyacente a un enemigo, activo en UT 20.
    const { state } = setup(
      [{ unitId: "unit.testGoliath", pos: [5, 5] }],
      [{ unitId: "unit.testDummy", pos: [5, 6], attrs: { VIT: 20 } }],
    );
    const s = startTurn(state, "A1", 20);
    return act(s, { type: "Attack", unitId: "A1", actionId: "weapon.testAxe", target: [5, 6] });
  }

  it("TC-113 un ataque preparado se encola en UT 26 y al vencer se resuelve con tiradas registradas", () => {
    const q = prepared();
    expect(first(q.events, "PreparedAttackQueued")).toMatchObject({
      attackerId: "A1",
      defenderId: "B1",
      ut: 26,
    });
    // Coste del turno: combatir (INI 1 → 12) + preparación 6.
    expect(first(q.events, "ActivationEnded")).toMatchObject({ turnTime: 18, nextUt: 38 });
    expect(q.state.stack.find((a) => a.kind === "preparedAttack")?.ut).toBe(26);
    const r = adv(withRolls(q.state, [0.5, 0.5]));
    expect(types(r.events).slice(0, 2)).toEqual(["PreparedAttackTriggered", "AttackResolved"]);
    const e = first(r.events, "AttackResolved");
    // Goliat FUE 2 hacha 4 alta contra RES 1: 2·2+4−1 = 7 · 1.0 = 700
    expect(e).toMatchObject({ prepared: true, rolls: [0.5, 0.5], damage: 700 });
    expect(first(r.events, "PreparedAttackTriggered").ut).toBe(26);
  });

  it("TC-114 un ataque preparado se anula si el objetivo sale del alcance medido desde la casilla actual", () => {
    let s = prepared().state;
    s = startTurn(s, "B1", 22);
    s = act(s, { type: "Move", unitId: "B1", to: [5, 8] }).state;
    s = act(s, { type: "EndActivation", unitId: "B1" }).state;
    const r = adv(s);
    expect(first(r.events, "PreparedAttackCancelled")).toMatchObject({
      reason: "FUERA_DE_ALCANCE",
      actionId: first(prepared().events, "PreparedAttackQueued").actionId, // P-11: nombra el arma
    });
    expect(only(r.events, "AttackResolved")).toHaveLength(0);
    expect(r.state.units.B1?.damage).toBe(0);
  });

  it("TC-114 DEC-018/BUG-012: si el ATACANTE se aleja, se anula aunque el objetivo no se haya movido", () => {
    let s = prepared().state;
    s = startTurn(s, "A1", 22);
    s = act(s, { type: "Move", unitId: "A1", to: [5, 3] }).state;
    s = act(s, { type: "EndActivation", unitId: "A1" }).state;
    const r = adv(s);
    expect(first(r.events, "PreparedAttackCancelled").reason).toBe("FUERA_DE_ALCANCE");
  });

  it("TC-114 se anula con motivo OBJETIVO_MUERTO si el objetivo muere antes de vencer", () => {
    let s = prepared().state;
    s = {
      ...s,
      units: {
        ...s.units,
        B1: { ...(s.units.B1 as NonNullable<typeof s.units.B1>), alive: false },
      },
    };
    const r = adv(s);
    expect(first(r.events, "PreparedAttackCancelled").reason).toBe("OBJETIVO_MUERTO");
    // P-11: un preparado que no golpea SIEMPRE lo dice (evento de anulación con motivo y arma), nunca en silencio.
    expect(first(r.events, "PreparedAttackCancelled").actionId).toBeTruthy();
    expect(only(r.events, "AttackResolved")).toHaveLength(0);
  });
});
