/** HU-003 tiradas reproducibles con semilla y repetición determinista (DEC-008, DEC-009). */
import { describe, expect, it } from "vitest";
import type { ArmyInput, DomainEvent, Intent } from "../src";
import { applyAll, createRng, decide, initMatch, nextFloat, peekRolls, replay, step } from "../src";
import { playOut } from "./bot";
import { CATALOG, makeMap } from "./fixtures/catalog";
import { adv, first, setup } from "./helpers";

const MAP = makeMap(10, 10, [
  [4, 4, "terrain.rock"],
  [5, 5, "terrain.rock"],
  [4, 5, "terrain.tree"],
  [5, 4, "terrain.water"],
]);

const ARMIES: ArmyInput[] = [
  {
    side: "A",
    units: [
      { unitId: "unit.soldier", rank: 2, pos: [1, 1] },
      { unitId: "unit.archer", rank: 1, pos: [2, 0] },
      { unitId: "unit.goliath", rank: 3, pos: [3, 1] },
      { unitId: "unit.assassin", rank: 1, pos: [0, 2] },
    ],
  },
  {
    side: "B",
    units: [
      { unitId: "unit.lancer", rank: 2, pos: [8, 8] },
      { unitId: "unit.magician", rank: 1, pos: [7, 9] },
      { unitId: "unit.druid", rank: 1, pos: [9, 7] },
      { unitId: "unit.soldier", rank: 4, pos: [6, 8] },
    ],
  },
];

function fullMatch(seed: number) {
  const init = initMatch(CATALOG, MAP, ARMIES, seed);
  const played = playOut(init.state, CATALOG);
  return { init, ...played, log: [...init.events, ...played.events] };
}

const rollsOf = (events: readonly DomainEvent[]) =>
  events.flatMap((e) => ("rolls" in e ? [...e.rolls] : []));

describe("HU-003 RNG con semilla", () => {
  it("TC-104 misma semilla → mismas tiradas en 1000 ejecuciones", () => {
    const ref = peekRolls(createRng(42), 64);
    for (let i = 0; i < 1000; i++) expect(peekRolls(createRng(42), 64)).toEqual(ref);
    expect(peekRolls(createRng(43), 64)).not.toEqual(ref);
    for (const r of ref) expect(r >= 0 && r < 1).toBe(true);
  });

  it("TC-104 el estado del generador es serializable y nextFloat es puro", () => {
    const g = createRng(7);
    const json = JSON.parse(JSON.stringify(g)) as typeof g;
    expect(nextFloat(json)).toEqual(nextFloat(g));
    expect(nextFloat(g)[0]).toBe(nextFloat(g)[0]);
  });

  it("TC-104 misma semilla e intenciones producen los mismos eventos y tiradas (partida completa, semilla 42)", () => {
    const a = fullMatch(42);
    const b = fullMatch(42);
    expect(a.events.length).toBeGreaterThan(50);
    expect(b.events).toEqual(a.events);
    expect(b.intents).toEqual(a.intents);
    const rolls = rollsOf(a.log);
    expect(rolls.length).toBeGreaterThan(20);
    expect(rollsOf(b.log)).toEqual(rolls);
    expect(a.state.status).toBe("ended");
    expect(fullMatch(7).events).not.toEqual(a.events);
  });

  it("TC-104 repetición: reducir el registro de eventos reproduce exactamente el estado final", () => {
    const m = fullMatch(42);
    expect(replay(m.log)).toEqual(m.state);
    expect(applyAll(m.init.state, m.events)).toEqual(m.state);
    expect(replay(m.init.events)).toEqual(m.init.state);
  });

  it("TC-104 reproducir las intenciones aceptadas sobre la misma semilla da los mismos eventos", () => {
    const m = fullMatch(42);
    let state = m.init.state;
    const events: DomainEvent[] = [];
    const first = adv(state);
    events.push(...first.events);
    state = first.state;
    for (const intent of m.intents) {
      const r = step(state, intent, CATALOG);
      if (!r.ok) throw new Error(r.reason);
      events.push(...r.events);
      state = r.state;
    }
    expect(events).toEqual(m.events);
  });

  it("TC-104 una instantánea JSON a mitad de partida continúa igual (estado serializable)", () => {
    const m = fullMatch(42);
    const cut = Math.floor(m.events.length / 2);
    const mid = applyAll(m.init.state, m.events.slice(0, cut));
    expect(JSON.parse(JSON.stringify(mid))).toEqual(mid);
  });

  it("TC-105 [núcleo] una tirada aportada en la intención se ignora: las del evento son las del servidor", () => {
    const mk = () => {
      const { state } = setup(
        [{ unitId: "unit.soldier", pos: [0, 0], attrs: { VIT: 10 } }],
        [{ unitId: "unit.testDummy", pos: [1, 0], attrs: { INI: 0, VIT: 10 } }],
        { seed: 99 },
      );
      return adv(state).state;
    };
    const intent: Intent = {
      type: "Attack",
      unitId: "A1",
      actionId: "weapon.simpleBlade",
      target: [1, 0],
    };
    const forged = { ...intent, rolls: [0.99, 0.99] } as Intent;
    const ref = decide(mk(), intent, CATALOG);
    const res = decide(mk(), forged, CATALOG);
    if (!ref.ok || !res.ok) throw new Error("rechazada");
    expect(res.events).toEqual(ref.events);
    const atk = first(res.events, "AttackResolved");
    expect(atk.rolls).toEqual(peekRolls(mk().rng, 2));
    expect(atk.rolls).not.toEqual([0.99, 0.99]);
  });
});
