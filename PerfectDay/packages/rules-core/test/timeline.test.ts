/** HU-001 pila de activación y HU-002 coste en UT con iniciativa. */
import { describe, expect, it } from "vitest";
import type { DomainEvent, Intent, MatchState } from "../src";
import { apply, compareAccidents, decide, emptyState, pushAccident } from "../src";
import { CATALOG } from "./fixtures/catalog";
import { act, adv, first, patchUnit, setup, withRolls } from "./helpers";

describe("HU-001 pila de activación", () => {
  it("TC-100 procesa los sucesos por UT con desempate estable: C(7), A(10), B(10), preparado(12)", () => {
    // A = A1 (INI 0 → UT 10), B = B1 (INI 0 → UT 10, insertado después), C = A2 (INI 3 → UT 7).
    let { state } = setup(
      [
        { unitId: "unit.testDummy", pos: [0, 0], attrs: { INI: 0 } },
        { unitId: "unit.testGoliath", pos: [5, 5], attrs: { INI: 3 } },
      ],
      [{ unitId: "unit.testDummy", pos: [5, 6], attrs: { INI: 0, VIT: 10 } }],
    );
    expect(state.stack.map((a) => [a.id, a.unitId, a.ut])).toEqual([
      ["acc-2", "A2", 7],
      ["acc-0", "A1", 10],
      ["acc-1", "B1", 10],
    ]);
    // Ataque preparado de C sobre B en UT 12 (dato del caso).
    state = pushAccident(state, {
      kind: "preparedAttack",
      ut: 12,
      prio: 0,
      unitId: "A2",
      targetId: "B1",
      actionId: "weapon.testAxe",
    });
    const processed: [string, string, number][] = [];
    const log = (evs: readonly DomainEvent[]) => {
      for (const e of evs) {
        if (e.type === "ActivationStarted") processed.push([e.accidentId, e.unitId, e.ut]);
        if (e.type === "PreparedAttackTriggered") processed.push([e.accidentId, "preparado", e.ut]);
      }
    };
    const script: Intent[] = [
      { type: "Move", unitId: "A2", to: [4, 6] }, // sigue adyacente a B
      { type: "EndActivation", unitId: "A2" },
      { type: "Wait", unitId: "A1" },
      { type: "Wait", unitId: "B1" },
    ];
    let r = adv(state);
    log(r.events);
    state = r.state;
    for (const intent of script) {
      state = act(state, intent).state;
      if (!state.active) {
        r = adv(state);
        log(r.events);
        state = r.state;
      }
    }
    expect(processed.slice(0, 4)).toEqual([
      ["acc-2", "A2", 7],
      ["acc-0", "A1", 10],
      ["acc-1", "B1", 10],
      ["acc-3", "preparado", 12],
    ]);
  });

  it("TC-100 orden total (UT, prioridad, secuencia) e identificadores estables en la inserción", () => {
    let s: MatchState = emptyState();
    s = pushAccident(s, { kind: "activation", ut: 10, prio: 0, unitId: "A" });
    s = pushAccident(s, { kind: "activation", ut: 10, prio: 0, unitId: "B" });
    s = pushAccident(s, { kind: "activation", ut: 7, prio: 0, unitId: "C" });
    s = pushAccident(s, { kind: "stateClear", ut: 7, prio: 1, unitId: "C", instanceId: "st-0" });
    s = pushAccident(s, { kind: "stateTick", ut: 7, prio: 0, unitId: "C", instanceId: "st-0" });
    expect(s.stack.map((a) => a.id)).toEqual(["acc-2", "acc-4", "acc-3", "acc-0", "acc-1"]);
    expect([...s.stack].sort(compareAccidents)).toEqual(s.stack);
  });

  it("TC-101 al morir una unidad se eliminan de la pila sus activaciones y ataques preparados", () => {
    // K (A1, INI 1 → UT 9) mata a D (B1) en UT 9; D tenía activación en 15 y preparado en 18.
    let { state } = setup(
      [{ unitId: "unit.testDummy", pos: [5, 5], attrs: { INI: 1, ATQ: 5, FUE: 5 } }],
      [
        { unitId: "unit.testGoliath", pos: [5, 6], attrs: { INI: 1 } },
        { unitId: "unit.testDummy", pos: [9, 9], attrs: { INI: 0 } },
      ],
    );
    state = {
      ...state,
      stack: state.stack.filter((a) => a.unitId !== "B1"),
    };
    state = pushAccident(state, { kind: "activation", ut: 15, prio: 0, unitId: "B1" });
    state = pushAccident(state, {
      kind: "preparedAttack",
      ut: 18,
      prio: 0,
      unitId: "B1",
      targetId: "A1",
      actionId: "weapon.testAxe",
    });
    const dIds = state.stack.filter((a) => a.unitId === "B1").map((a) => a.id);
    expect(dIds).toHaveLength(2);
    state = patchUnit(state, "B1", { damage: 299 });
    let r = adv(state);
    expect(first(r.events, "ActivationStarted")).toMatchObject({ unitId: "A1", ut: 9 });
    state = withRolls(r.state, [0.5, 0.5]);
    const atk = act(state, {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [5, 6],
    });
    const died = first(atk.events, "UnitDied");
    expect(died.unitId).toBe("B1");
    expect([...died.purged].sort()).toEqual([...dIds].sort());
    state = atk.state;
    expect(state.stack.some((a) => a.unitId === "B1")).toBe(false);
    // Seguir avanzando hasta pasar UT 18: ningún suceso de D se procesa.
    const all: DomainEvent[] = [];
    state = { ...state, rng: { kind: "sfc32", s: [1, 2, 3, 4] } };
    for (let i = 0; i < 8 && state.status === "playing"; i++) {
      r = adv(state);
      all.push(...r.events);
      state = r.state;
      const active = state.active;
      if (active) state = act(state, { type: "Wait", unitId: active.unitId }).state;
    }
    expect(state.time).toBeGreaterThan(18);
    expect(JSON.stringify(all)).not.toContain('"B1"');
    for (const id of dIds) expect(JSON.stringify(all)).not.toContain(`"${id}"`);
  });

  it("TC-101 [error] intentar actuar con una unidad que no es la activa se rechaza y el estado no cambia", () => {
    const { state: s0 } = setup(
      [{ unitId: "unit.soldier", pos: [0, 0] }],
      [{ unitId: "unit.soldier", pos: [5, 5] }],
    );
    const { state } = adv(s0);
    expect(state.active?.unitId).toBe("A1");
    const before = structuredClone(state);
    const r = decide(state, { type: "Wait", unitId: "B1" }, CATALOG);
    expect(r).toMatchObject({ ok: false, reason: "NO_ES_SU_ACTIVACION" });
    expect(state).toEqual(before);
  });
});

describe("HU-002 coste en UT con iniciativa", () => {
  it("TC-102 un asesino (INI 3) activado en UT 7 que mueve (7) y ataca (9) vuelve a actuar en UT 23", () => {
    let { state } = setup(
      [{ unitId: "unit.assassin", pos: [0, 0], attrs: { VIT: 10 } }],
      [{ unitId: "unit.testDummy", pos: [3, 0], attrs: { INI: 0, VIT: 10 } }],
    );
    state = adv(state).state;
    expect(state.active).toMatchObject({ unitId: "A1", startedAt: 7 });
    const mv = act(state, { type: "Move", unitId: "A1", to: [2, 0] });
    expect(first(mv.events, "UnitMoved").utCost).toBe(7);
    const atk = act(withRolls(mv.state, [0.5, 0.5]), {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.poisonedKnife",
      target: [3, 0],
    });
    expect(first(atk.events, "ActivationEnded")).toMatchObject({ turnTime: 16, nextUt: 23 });
    expect(atk.state.stack.find((a) => a.unitId === "A1" && a.kind === "activation")?.ut).toBe(23);
  });

  it("TC-103 [núcleo] un coste en UT declarado en la intención se ignora y el reloj compartido no cambia", () => {
    let { state } = setup(
      [{ unitId: "unit.assassin", pos: [0, 0] }],
      [{ unitId: "unit.soldier", pos: [9, 9] }],
    );
    state = adv(state).state;
    const time = state.time;
    const forged = { type: "Move", unitId: "A1", to: [1, 0], cost: 1, utCost: 1 } as Intent;
    const mv = act(state, forged);
    expect(first(mv.events, "UnitMoved").utCost).toBe(7);
    expect(mv.state.time).toBe(time);
    const end = act(mv.state, { type: "EndActivation", unitId: "A1", turnTime: 1 } as Intent);
    expect(first(end.events, "ActivationEnded")).toMatchObject({ turnTime: 7, nextUt: time + 7 });
    expect(end.state.time).toBe(time);
  });

  it("TC-103 [núcleo] cerrar la activación sin actuar cuesta lo mismo que esperar (nunca 0 UT)", () => {
    let { state } = setup(
      [{ unitId: "unit.soldier", pos: [0, 0] }],
      [{ unitId: "unit.soldier", pos: [9, 9] }],
    );
    state = adv(state).state;
    const r = act(state, { type: "EndActivation", unitId: "A1" });
    expect(first(r.events, "ActivationEnded").turnTime).toBe(5);
    expect(apply(state, r.events[0] as DomainEvent).active).toBeNull();
  });
});
