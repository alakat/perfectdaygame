/**
 * Núcleo del daño v2 (DEC-096, ESP-013): TC-980 determinismo, TC-981 a TC-984 crítico condicional, TC-986 escalas,
 * TC-989 piezas sueltas, TC-992 la previsión contiene al golpe real con v1 y con v2 y TC-993 la previsión con v2.
 * El conjunto de reglas de estos tests es fijo (no el de reglas.json) para que las cifras no dependan de la
 * calibración.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  withRuleset,
  type Attrs,
  type Catalog,
  type Modifier,
  type Ruleset,
} from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  advance,
  applyAll,
  createRng,
  critCauses,
  decide,
  initMatch,
  isHarmfulState,
  previewStrike,
  type Cell,
  type DomainEvent,
  type Intent,
  type MatchState,
} from "../src";
import { CATALOG, makeMap } from "./fixtures/catalog";
import { first, only, patchUnit, startTurn } from "./helpers";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}

const V2: Ruleset = {
  id: "v2-test",
  name: "v2 de prueba",
  piezas: { d1: true, d2: true, d3: true, p03: true },
  critico: { mult: 1.5, con: { preparado: true, estado: true, apoyo: true } },
  escala: { pv: 30, dano: 10 },
  formula: { impactoBase: 1, impactoMin: 0.1, danoMin: 1 },
  catalogo: [],
};
const con = (piezas: Partial<Ruleset["piezas"]>, extra: Partial<Ruleset> = {}): Ruleset => ({
  ...V2,
  ...extra,
  piezas: { ...V2.piezas, ...piezas },
});

/** Catálogo de fixture con un estado beneficioso, un apoyo sin efecto y un rival con muletas de v1. */
const BASE: Catalog = {
  ...CATALOG,
  states: {
    ...CATALOG.states,
    "state.coraza": {
      id: "state.coraza",
      name: "Coraza",
      modifiers: [{ attr: "DEF", add: 3 }],
      durationUt: 20,
    },
  },
  supports: {
    ...CATALOG.supports,
    "support.apagado": {
      id: "support.apagado",
      name: "Apoyo apagado",
      order: "offensive",
      influence: { kind: "square", min: 1, max: 1 },
      modifiers: [{ attr: "ATQ", add: 0 }],
    },
  },
  weapons: {
    ...CATALOG.weapons,
    // Arma «de rival» con las muletas de v1: impacto base 0,4 y daño mínimo 0,5.
    "weapon.rivalBlade": {
      ...(CATALOG.weapons["weapon.simpleBlade"] as NonNullable<(typeof CATALOG.weapons)[string]>),
      id: "weapon.rivalBlade",
      name: "Espada rival",
      hit: {
        base: 0.4,
        attrCoef: 0.1,
        attack: "ATQ",
        defense: "DEF",
        luck: 1,
        min: 0.1,
        distanceFalloff: 0,
      },
      damage: {
        source: "FUE",
        sourceCoef: 1,
        defense: "RES",
        min: 0.5,
        critAt: 0.9,
        critMult: 2,
        weakAt: 0.1,
        weakMult: 0.5,
        distanceFalloff: 0,
      },
    },
  },
  units: {
    ...CATALOG.units,
    "unit.rival": {
      ...(CATALOG.units["unit.soldier"] as NonNullable<(typeof CATALOG.units)[string]>),
      id: "unit.rival",
      name: "Rival",
      actions: ["weapon.rivalBlade"],
      counterAction: "weapon.rivalBlade",
    },
    "unit.mudo": {
      ...(CATALOG.units["unit.testBanner"] as NonNullable<(typeof CATALOG.units)[string]>),
      id: "unit.mudo",
      name: "Portaestandarte apagado",
      supportId: "support.apagado",
    },
  },
};
const CAT2 = withRuleset(BASE, V2);

interface Spec {
  readonly unitId: string;
  readonly pos: Cell;
  readonly attrs?: Partial<Attrs>;
}

function partida(cat: Catalog, a: readonly Spec[], b: readonly Spec[], seed = 1): MatchState {
  const army = (side: "A" | "B", specs: readonly Spec[]) => ({
    side,
    units: specs.map((s) => {
      const def = cat.units[s.unitId];
      if (!def) throw new Error(s.unitId);
      return { unitId: s.unitId, rank: 1, pos: s.pos, attrs: { ...def.baseAttrs, ...s.attrs } };
    }),
  });
  const { state } = initMatch(cat, makeMap(9, 9), [army("A", a), army("B", b)], seed);
  return state;
}

function conEstado(state: MatchState, id: string, stateId: string, modifiers: readonly Modifier[]) {
  const u = state.units[id];
  if (!u) throw new Error(id);
  return patchUnit(state, id, {
    states: [
      ...u.states,
      { instanceId: `st-${id}-${stateId}`, stateId, appliedAt: 0, endsAt: 100_000, modifiers },
    ],
  });
}

function atacar(cat: Catalog, state: MatchState, unitId: string, actionId: string, target: Cell) {
  const s = startTurn(state, unitId, state.time + 1);
  const r = decide(s, { type: "Attack", unitId, actionId, target }, cat);
  if (!r.ok) throw new Error(`${r.reason}: ${r.message}`);
  return { before: s, events: r.events, after: applyAll(s, r.events) };
}

describe("TC-980 con v2 el daño de un golpe es determinista", () => {
  it("TC-980 el mismo estado da el mismo daño con cualquier semilla y el golpe no consume tiradas", () => {
    const s = partida(
      CAT2,
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5] }],
    );
    const vistos = new Set<number>();
    const contras = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = atacar(CAT2, { ...s, rng: createRng(seed) }, "A1", "weapon.simpleBlade", [4, 5]);
      const golpe = first(r.events, "AttackResolved");
      const contra = first(r.events, "CounterAttackResolved");
      vistos.add(golpe.damage);
      contras.add(contra.damage);
      expect(golpe.rolls).toEqual([]);
      expect(contra.rolls).toEqual([]);
      expect(golpe.weak).toBe(false);
      // El generador de la partida no avanza: ni el golpe ni el contraataque tiran.
      expect(r.after.rng).toEqual(r.before.rng);
    }
    // Soldado (FUE 1) con espada de fuerza 3 contra soldado (RES 1, DEF 2 = su ATQ): bruto 3 × impacto 1 × 10.
    expect([...vistos]).toEqual([30]);
    expect([...contras]).toEqual([30]);
    evidence("TC-980", "determinismo.json", {
      semillas: 200,
      dano: [...vistos],
      contra: [...contras],
    });
  });

  it("TC-980 [alternativo] con v1 el mismo golpe sí depende de la semilla y lleva dos tiradas", () => {
    const s = partida(
      BASE,
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5] }],
    );
    const vistos = new Set<number>();
    for (let seed = 1; seed <= 50; seed++) {
      const r = atacar(BASE, { ...s, rng: createRng(seed) }, "A1", "weapon.simpleBlade", [4, 5]);
      const golpe = first(r.events, "AttackResolved");
      expect(golpe.rolls).toHaveLength(2);
      expect(golpe.critBy).toBeUndefined();
      vistos.add(golpe.damage);
    }
    expect(vistos.size).toBeGreaterThan(20);
  });

  it("TC-980 el hechizo de daño tampoco tira para el daño: solo queda la tirada de lanzamiento", () => {
    const s = partida(
      CAT2,
      [{ unitId: "unit.testMage", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 6] }],
    );
    const danos = new Set<number>();
    for (let seed = 1; seed <= 100; seed++) {
      const t = startTurn({ ...s, rng: createRng(seed) }, "A1", s.time + 1);
      const r = decide(
        t,
        { type: "Cast", unitId: "A1", spellId: "spell.testBolt", target: [4, 6] },
        CAT2,
      );
      if (!r.ok) throw new Error(r.reason);
      for (const e of only(r.events, "SpellEffectResolved")) {
        if (e.failure) continue;
        expect(e.rolls).toEqual([]);
        danos.add(e.damageDelta);
      }
    }
    // AM 3 contra AM 1: bruto 2 × impacto (ATQ 1 − DEF 2 → 0,9) × 10 = 18.
    expect([...danos]).toEqual([18]);
  });
});

describe("TC-981 crítico por ataque preparado", () => {
  it("TC-981 el impacto de un ataque preparado es crítico y lo dice el suceso", () => {
    const s = partida(
      CAT2,
      [{ unitId: "unit.testGoliath", pos: [4, 4] }],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );
    const r = atacar(CAT2, s, "A1", "weapon.testAxe", [4, 5]);
    expect(only(r.events, "PreparedAttackQueued")).toHaveLength(1);
    // Se avanza hasta el impacto (las activaciones intermedias esperan).
    let st = r.after;
    let golpe: Extract<DomainEvent, { type: "AttackResolved" }> | undefined;
    for (let i = 0; i < 50 && !golpe && st.status === "playing"; i++) {
      const ev = advance(st, CAT2);
      st = applyAll(st, ev);
      golpe = only(ev, "AttackResolved")[0];
      if (golpe || !st.active) continue;
      const w = decide(st, { type: "Wait", unitId: st.active.unitId }, CAT2);
      if (!w.ok) throw new Error(w.reason);
      st = applyAll(st, w.events);
    }
    if (!golpe) throw new Error("el ataque preparado no llegó a impactar");
    expect(golpe.prepared).toBe(true);
    expect(golpe.crit).toBe(true);
    expect(golpe.critBy).toEqual(["preparado"]);
    expect(golpe.multiplier).toBe(1.5);
    // Hacha de prueba (DMG_HIGH: 2·FUE): 2·2 + 4 − 1 = 7; impacto 1 (ATQ 1 − DEF 1); × 1,5 × 10 = 105.
    expect(golpe.damage).toBe(105);
  });
});

describe("TC-982 crítico por estado alterado perjudicial del objetivo", () => {
  const escena = () =>
    partida(
      CAT2,
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );

  it("TC-982 un objetivo paralizado o envenenado recibe crítico", () => {
    for (const [stateId, mods] of [
      ["state.paralyzed", [{ attr: "MOV", add: -3 }]],
      ["state.poisoned", []],
    ] as const) {
      const s = conEstado(escena(), "B1", stateId, mods);
      const golpe = first(
        atacar(CAT2, s, "A1", "weapon.simpleBlade", [4, 5]).events,
        "AttackResolved",
      );
      expect(golpe.critBy, stateId).toEqual(["estado"]);
      // Bruto 3 × impacto 1,1 (ATQ 2 − DEF 1) × 1,5 × 10 = 49,5 → 50.
      expect(golpe.damage, stateId).toBe(50);
    }
  });

  it("TC-982 [alternativo] un estado solo beneficioso no abre el crítico", () => {
    const s = conEstado(escena(), "B1", "state.coraza", [{ attr: "DEF", add: 3 }]);
    const golpe = first(
      atacar(CAT2, s, "A1", "weapon.simpleBlade", [4, 5]).events,
      "AttackResolved",
    );
    expect(golpe.crit).toBe(false);
    expect(golpe.critBy).toBeUndefined();
    // DEF 1 + 3: impacto 1 + 0,1·(2 − 4) = 0,8 → 3 × 0,8 × 10 = 24.
    expect(golpe.damage).toBe(24);
    const u = s.units["B1"];
    expect(u && u.states.every((x) => !isHarmfulState(CAT2, x))).toBe(true);
  });

  it("TC-982 la daga envenenadora deja abierto el crítico para el golpe siguiente", () => {
    const s = partida(
      CAT2,
      [
        { unitId: "unit.assassin", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [5, 5] },
      ],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );
    const uno = atacar(CAT2, s, "A1", "weapon.poisonedKnife", [4, 5]);
    expect(first(uno.events, "AttackResolved").crit).toBe(false);
    expect(only(uno.events, "StateApplied")).toHaveLength(1);
    const dos = atacar(CAT2, uno.after, "A2", "weapon.simpleBlade", [4, 5]);
    expect(first(dos.events, "AttackResolved").critBy).toEqual(["estado"]);
  });
});

describe("TC-983 crítico por golpe con apoyo", () => {
  it("TC-983 un atacante cubierto por un apoyo ofensivo golpea con crítico; quien da el apoyo no se apoya", () => {
    const s = partida(
      CAT2,
      [
        { unitId: "unit.testDummy", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [3, 4] },
      ],
      [
        { unitId: "unit.testDummy", pos: [4, 5] },
        { unitId: "unit.testDummy", pos: [3, 5] },
      ],
    );
    const apoyado = first(
      atacar(CAT2, s, "A1", "weapon.simpleBlade", [4, 5]).events,
      "AttackResolved",
    );
    expect(apoyado.critBy).toEqual(["apoyo"]);
    // Bruto 3; impacto 1 + 0,1·(1 + 2 − 1) = 1,2; × 1,5 × 10 = 54.
    expect(apoyado.damage).toBe(54);
    // El soldado da el apoyo: su propio golpe no lo recibe (A1 no da apoyo).
    const portador = first(
      atacar(CAT2, s, "A2", "weapon.simpleBlade", [3, 5]).events,
      "AttackResolved",
    );
    expect(portador.crit).toBe(false);
    expect(portador.damage).toBe(33);
  });

  it("TC-983 [alternativo] un apoyo defensivo o un apoyo sin efecto no dan crítico", () => {
    const defensivo = partida(
      CAT2,
      [
        { unitId: "unit.testDummy", pos: [4, 4] },
        { unitId: "unit.lancer", pos: [3, 4] },
      ],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );
    expect(
      first(atacar(CAT2, defensivo, "A1", "weapon.simpleBlade", [4, 5]).events, "AttackResolved")
        .crit,
    ).toBe(false);
    const apagado = partida(
      CAT2,
      [
        { unitId: "unit.testDummy", pos: [4, 4] },
        { unitId: "unit.mudo", pos: [3, 4] },
      ],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );
    expect(
      first(atacar(CAT2, apagado, "A1", "weapon.simpleBlade", [4, 5]).events, "AttackResolved")
        .crit,
    ).toBe(false);
  });
});

describe("TC-984 un solo crítico: sin condición no lo hay, no se acumula y no existe el roce", () => {
  it("TC-984 sin ninguna condición el golpe es normal con cualquier semilla", () => {
    const s = partida(
      CAT2,
      [{ unitId: "unit.testDummy", pos: [4, 4] }],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );
    for (let seed = 1; seed <= 100; seed++) {
      const g = first(
        atacar(CAT2, { ...s, rng: createRng(seed) }, "A1", "weapon.simpleBlade", [4, 5]).events,
        "AttackResolved",
      );
      expect(g.crit).toBe(false);
      expect(g.weak).toBe(false);
      expect(g.multiplier).toBe(1);
      expect(g.damage).toBe(30);
    }
  });

  it("TC-984 dos condiciones a la vez dan el mismo multiplicador que una y el suceso lista las dos", () => {
    const s = conEstado(
      partida(
        CAT2,
        [
          { unitId: "unit.testDummy", pos: [4, 4] },
          { unitId: "unit.soldier", pos: [3, 4] },
        ],
        [{ unitId: "unit.testDummy", pos: [4, 5] }],
      ),
      "B1",
      "state.poisoned",
      [],
    );
    const g = first(atacar(CAT2, s, "A1", "weapon.simpleBlade", [4, 5]).events, "AttackResolved");
    expect(g.critBy).toEqual(["estado", "apoyo"]);
    expect(g.multiplier).toBe(1.5);
    expect(g.damage).toBe(54);
  });

  it("TC-984 [alternativo] cada condición se puede apagar en el conjunto de reglas", () => {
    const sinApoyo = withRuleset(
      BASE,
      con({}, { critico: { mult: 1.5, con: { preparado: true, estado: true, apoyo: false } } }),
    );
    const s = partida(
      sinApoyo,
      [
        { unitId: "unit.testDummy", pos: [4, 4] },
        { unitId: "unit.soldier", pos: [3, 4] },
      ],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );
    const a = s.units["A1"];
    const b = s.units["B1"];
    if (!a || !b) throw new Error("sin unidades");
    expect(critCauses(s, sinApoyo, a, b, false)).toEqual([]);
    expect(critCauses(s, sinApoyo, a, b, true)).toEqual(["preparado"]);
    expect(critCauses(s, CAT2, a, b, false)).toEqual(["apoyo"]);
    // Con las reglas originales no hay causas: el crítico va por tirada.
    expect(critCauses(s, BASE, a, b, true)).toEqual([]);
  });
});

describe("TC-986 escalas de v2", () => {
  it("TC-986 PV máximos = VIT × 30, daño × 10, y la cura y el veneno siguen la escala de PV", () => {
    const s = partida(
      CAT2,
      [
        { unitId: "unit.soldier", pos: [4, 4] },
        { unitId: "unit.druid", pos: [3, 4] },
      ],
      [
        { unitId: "unit.testDummy", pos: [4, 5] },
        { unitId: "unit.goliath", pos: [7, 7] },
      ],
    );
    expect(s.units["A1"]?.maxPv).toBe(60);
    expect(s.units["B1"]?.maxPv).toBe(90);
    expect(s.units["B2"]?.maxPv).toBe(90);
    // Los PM no cambian de escala.
    expect(s.units["A2"]?.pm).toBe(200);
    expect(CAT2.rules.damageScale).toBe(10);
    // Con v1 la misma partida tiene PV × 100.
    const v1 = partida(
      BASE,
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.goliath", pos: [4, 5] }],
    );
    expect(v1.units["A1"]?.maxPv).toBe(200);
    expect(v1.units["B1"]?.maxPv).toBe(300);

    // Cura: se mide en vida, AM 2 × 30 = 60 PV; como mucho, el daño sufrido (45).
    const herido = patchUnit(s, "A1", { damage: 45 });
    const t = startTurn({ ...herido, rng: createRng(3) }, "A2", herido.time + 1);
    let curado: number | null = null;
    for (let seed = 1; seed <= 20 && curado === null; seed++) {
      const r = decide(
        { ...t, rng: createRng(seed) },
        { type: "Cast", unitId: "A2", spellId: "spell.cura", target: [4, 4] },
        CAT2,
      );
      if (!r.ok) throw new Error(r.reason);
      const e = only(r.events, "SpellEffectResolved")[0];
      if (e) curado = e.damageDelta;
    }
    expect(curado).toBe(-45);

    // Veneno: 10 % de los PV máximos (90) = 9 por tick.
    const g = atacar(
      CAT2,
      partida(
        CAT2,
        [{ unitId: "unit.assassin", pos: [4, 4] }],
        [{ unitId: "unit.testDummy", pos: [4, 5] }],
      ),
      "A1",
      "weapon.poisonedKnife",
      [4, 5],
    );
    let st = g.after;
    let tick: Extract<DomainEvent, { type: "StateTicked" }> | undefined;
    for (let i = 0; i < 40 && !tick && st.status === "playing"; i++) {
      const ev = advance(st, CAT2);
      st = applyAll(st, ev);
      tick = ev.find(
        (e): e is Extract<DomainEvent, { type: "StateTicked" }> => e.type === "StateTicked",
      );
      if (tick || !st.active) continue;
      const w = decide(st, { type: "Wait", unitId: st.active.unitId }, CAT2);
      if (!w.ok) throw new Error(w.reason);
      st = applyAll(st, w.events);
    }
    expect(tick?.damageDelta).toBe(9);
  });

  it("TC-986 una sola fórmula: el arma con las muletas de v1 pega igual que la misma arma sin ellas", () => {
    const s = partida(
      CAT2,
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.rival", pos: [4, 5] }],
    );
    const r = atacar(CAT2, s, "A1", "weapon.simpleBlade", [4, 5]);
    const propio = first(r.events, "AttackResolved");
    const rival = first(r.events, "CounterAttackResolved");
    // Mismos atributos y misma fuerza de arma: mismo daño en los dos sentidos.
    expect(rival.damage).toBe(propio.damage);
    expect(propio.damage).toBe(30);
    expect(CAT2.weapons["weapon.rivalBlade"]?.hit.base).toBe(1);
    expect(CAT2.weapons["weapon.rivalBlade"]?.damage.min).toBe(1);
    // Con v1 el rival usa su fórmula oculta (impacto base 0,4): con las tiradas centrales pega menos de la mitad.
    const v1 = partida(
      BASE,
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.rival", pos: [4, 5], attrs: { VIT: 9 } }],
    );
    const t = startTurn(v1, "A1", v1.time + 1);
    const r1 = decide(
      { ...t, rng: { kind: "script", rolls: [0.5, 0.5, 0.5, 0.5], index: 0 } },
      { type: "Attack", unitId: "A1", actionId: "weapon.simpleBlade", target: [4, 5] },
      BASE,
    );
    if (!r1.ok) throw new Error(r1.reason);
    expect(first(r1.events, "AttackResolved").damage).toBe(300);
    expect(first(r1.events, "CounterAttackResolved").damage).toBe(120);
  });
});

describe("TC-989 las piezas del conjunto se activan por separado en el motor", () => {
  const golpe = (cat: Catalog, seed: number) => {
    const s = partida(
      cat,
      [{ unitId: "unit.testDummy", pos: [4, 4] }],
      [{ unitId: "unit.testDummy", pos: [4, 5] }],
    );
    return first(
      atacar(cat, { ...s, rng: createRng(seed) }, "A1", "weapon.simpleBlade", [4, 5]).events,
      "AttackResolved",
    );
  };

  it("TC-989 solo D-1: sin tirada de impacto, con crítico y roce por tirada y escala de v1", () => {
    const cat = withRuleset(BASE, con({ d2: false, d3: false, p03: false }));
    const vistos = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
      const g = golpe(cat, seed);
      expect(g.rolls).toHaveLength(1);
      expect(g.hitMod).toBe(1);
      vistos.add(g.damage);
    }
    // Bruto 3 × impacto 1 × 100: 300 normal, 600 crítico, 150 roce. Nada más.
    expect([...vistos].sort((a, b) => a - b)).toEqual([150, 300, 600]);
  });

  it("TC-989 solo D-2: tirada de impacto, sin crítico ni roce por tirada", () => {
    const cat = withRuleset(BASE, con({ d1: false, d3: false, p03: false }));
    const vistos = new Set<number>();
    for (let seed = 1; seed <= 100; seed++) {
      const g = golpe(cat, seed);
      expect(g.rolls).toHaveLength(1);
      expect(g.multiplier).toBe(1);
      expect(g.weak).toBe(false);
      vistos.add(g.damage);
    }
    expect(vistos.size).toBeGreaterThan(50);
    expect(Math.min(...vistos)).toBeGreaterThanOrEqual(150);
    expect(Math.max(...vistos)).toBeLessThanOrEqual(450);
  });

  it("TC-989 solo D-3: escalas nuevas con las dos tiradas de v1", () => {
    const cat = withRuleset(BASE, con({ d1: false, d2: false, p03: false }));
    const s = partida(
      cat,
      [{ unitId: "unit.soldier", pos: [4, 4] }],
      [{ unitId: "unit.soldier", pos: [4, 5] }],
    );
    expect(s.units["A1"]?.maxPv).toBe(60);
    const g = golpe(cat, 7);
    expect(g.rolls).toHaveLength(2);
    expect(g.damage).toBeLessThanOrEqual(90);
  });

  it("TC-989 solo P-03: el motor resuelve exactamente como v1", () => {
    const cat = withRuleset(BASE, con({ d1: false, d2: false, d3: false }));
    for (let seed = 1; seed <= 30; seed++) {
      const a = golpe(cat, seed);
      const b = golpe(BASE, seed);
      expect(a).toEqual(b);
    }
  });
});

// --- TC-992: la previsión contiene al golpe real, con v1 y con v2 ---------------------------------------------------

function azar(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const UNIDADES = [
  "unit.soldier",
  "unit.lancer",
  "unit.archer",
  "unit.goliath",
  "unit.magician",
  "unit.assassin",
  "unit.druid",
  "unit.testMage",
  "unit.testDummy",
  "unit.testBanner",
  "unit.testGoliath",
  "unit.rival",
];
const ESTADOS: [string, Modifier[]][] = [
  ["state.paralyzed", [{ attr: "MOV", add: -3 }]],
  ["state.coraza", [{ attr: "DEF", add: 3 }]],
  ["state.poisoned", []],
];

function escena(cat: Catalog, seed: number): MatchState {
  const r = azar(seed);
  const libres: Cell[] = [];
  for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) libres.push([x, y]);
  const toma = (): Cell => libres.splice(Math.floor(r() * libres.length), 1)[0] ?? [0, 0];
  const spec = (): Spec => {
    const unitId = UNIDADES[Math.floor(r() * UNIDADES.length)] ?? "unit.soldier";
    const base = cat.units[unitId]?.baseAttrs;
    const mas = (k: keyof Attrs) => (base?.[k] ?? 1) + Math.floor(r() * 3);
    return {
      unitId,
      pos: toma(),
      attrs: {
        ATQ: mas("ATQ"),
        DEF: mas("DEF"),
        FUE: mas("FUE"),
        RES: mas("RES"),
        VIT: mas("VIT"),
        AM: mas("AM"),
      },
    };
  };
  let s = partida(cat, [spec(), spec(), spec(), spec()], [spec(), spec(), spec(), spec()], seed);
  s = applyAll(s, advance(s, cat));
  for (const id of s.unitOrder) {
    const u = s.units[id];
    if (!u) continue;
    if (r() < 0.4) s = patchUnit(s, id, { damage: Math.floor(r() * (u.maxPv - 1)) });
    if (r() < 0.35) {
      const e = ESTADOS[Math.floor(r() * ESTADOS.length)];
      if (e) s = conEstado(s, id, e[0], e[1]);
    }
  }
  return s;
}

/** Resuelve la intención con el motor real y devuelve el daño por unidad (golpe, contraataque y efecto de hechizo). */
function resolver(cat: Catalog, state: MatchState, intent: Intent, seed: number) {
  const s0 = { ...state, rng: createRng(seed) };
  const r = decide(s0, intent, cat);
  if (!r.ok) return null;
  const events: DomainEvent[] = [...r.events];
  let s = applyAll(s0, r.events);
  if (r.events.some((e) => e.type === "PreparedAttackQueued")) {
    for (let i = 0; i < 200 && s.status === "playing"; i++) {
      const more = advance(s, cat);
      s = applyAll(s, more);
      events.push(...more);
      if (more.some((e) => e.type === "PreparedAttackTriggered")) break;
      if (!s.active) break;
      const w = decide(s, { type: "Wait", unitId: s.active.unitId }, cat);
      if (!w.ok) break;
      s = applyAll(s, w.events);
    }
  }
  const delta = new Map<string, number>();
  let contra: number | null = null;
  const fallo = events.some((e) => e.type === "SpellFailed");
  for (const e of events) {
    if (e.type === "AttackResolved") delta.set(e.defenderId, e.damage);
    else if (e.type === "CounterAttackResolved") contra = e.damage;
    else if (e.type === "SpellEffectResolved" && !e.failure)
      delta.set(e.targetId, Math.abs(e.damageDelta));
  }
  return { delta, contra, fallo };
}

describe("TC-992 la previsión contiene al golpe real, con v1 y con v2 (propiedad)", () => {
  for (const [nombre, cat] of [
    ["v1", BASE],
    ["v2", CAT2],
  ] as const) {
    it(`TC-992 ${nombre}: en escenas al azar, todo lo que resuelve el motor cae en [mín, máx] de la previsión`, () => {
      const cuenta = {
        previsiones: 0,
        golpes: 0,
        contraataques: 0,
        criticos: 0,
        exactos: 0,
        preparados: 0,
      };
      for (let seed = 1; seed <= 16; seed++) {
        const s = escena(cat, seed);
        for (const id of s.unitOrder) {
          const u = s.units[id];
          if (!u?.alive) continue;
          for (const actionId of cat.units[u.unitId]?.actions ?? []) {
            const arma = cat.weapons[actionId] !== undefined;
            let probados = 0;
            for (const tid of s.unitOrder) {
              if (probados >= 2) break;
              const t = s.units[tid];
              if (!t?.alive || tid === id) continue;
              const p = previewStrike(s, cat, {
                attackerId: id,
                actionId,
                target: t.pos,
                desglose: false,
              });
              if (!p.ok) continue;
              probados++;
              cuenta.previsiones++;
              if (p.preparado) cuenta.preparados++;
              const previstos = new Map(
                [...(p.objetivo ? [p.objetivo] : []), ...p.otros].map((x) => [x.unitId, x]),
              );
              const jugable = startTurn(s, id, s.time + 1);
              const intent: Intent = arma
                ? { type: "Attack", unitId: id, actionId, target: t.pos }
                : { type: "Cast", unitId: id, spellId: actionId, target: t.pos };
              for (let k = 1; k <= 40; k++) {
                const o = resolver(cat, jugable, intent, seed * 1000 + k);
                if (!o || o.fallo) continue;
                for (const [uid, d] of o.delta) {
                  const pr = previstos.get(uid);
                  expect(
                    pr,
                    `${nombre} ${id} ${actionId} → ${uid}: golpe sin previsión`,
                  ).toBeDefined();
                  if (!pr) continue;
                  cuenta.golpes++;
                  expect(d, `${nombre} ${id} ${actionId} → ${uid}`).toBeGreaterThanOrEqual(pr.min);
                  expect(d, `${nombre} ${id} ${actionId} → ${uid}`).toBeLessThanOrEqual(pr.max);
                  if (pr.min === pr.max) cuenta.exactos++;
                  if (pr.criticoPor.length > 0) cuenta.criticos++;
                }
                if (o.contra !== null) {
                  cuenta.contraataques++;
                  expect(
                    p.contraataque,
                    `${nombre} ${id} ${actionId}: contraataque sin previsión`,
                  ).not.toBeNull();
                  if (p.contraataque) {
                    expect(o.contra).toBeGreaterThanOrEqual(p.contraataque.min);
                    expect(o.contra).toBeLessThanOrEqual(p.contraataque.max);
                  }
                }
              }
            }
          }
        }
      }
      evidence("TC-992", `propiedad-${nombre}.json`, cuenta);
      expect(cuenta.previsiones).toBeGreaterThan(80);
      expect(cuenta.golpes).toBeGreaterThan(2000);
      expect(cuenta.contraataques).toBeGreaterThan(50);
      expect(cuenta.preparados).toBeGreaterThan(2);
      if (nombre === "v2") {
        // Con v2 la previsión no es una banda: mínimo = máximo en todos los golpes, y hay críticos previstos.
        expect(cuenta.exactos).toBe(cuenta.golpes);
        expect(cuenta.criticos).toBeGreaterThan(100);
      } else {
        expect(cuenta.criticos).toBe(0);
      }
    });
  }
});

describe("TC-993 la previsión con v2", () => {
  it("TC-993 da una sola cifra, separa el contraataque y dice por qué el golpe es crítico", () => {
    const s = conEstado(
      partida(
        CAT2,
        [{ unitId: "unit.soldier", pos: [4, 4] }],
        [{ unitId: "unit.soldier", pos: [4, 5] }],
      ),
      "B1",
      "state.paralyzed",
      [{ attr: "MOV", add: -3 }],
    );
    const p = previewStrike(s, CAT2, {
      attackerId: "A1",
      actionId: "weapon.simpleBlade",
      targetId: "B1",
    });
    if (!p.ok || !p.objetivo || !p.contraataque) throw new Error("previsión incompleta");
    expect(p.objetivo.min).toBe(45);
    expect(p.objetivo.max).toBe(45);
    expect(p.objetivo.tipico).toEqual({ p10: 45, p90: 45, mediana: 45, esperado: 45 });
    expect(p.objetivo.critico).toBe(1);
    expect(p.objetivo.roce).toBe(0);
    expect(p.objetivo.criticoPor).toEqual(["estado"]);
    expect(p.objetivo.pvRestantes.min).toBe(15);
    expect(p.objetivo.letal.posible).toBe(false);
    // El contraataque es una previsión aparte (no un «otro» afectado) y no es crítico.
    expect(p.otros).toEqual([]);
    expect(p.contraataque.unitId).toBe("A1");
    expect(p.contraataque.min).toBe(30);
    expect(p.contraataque.max).toBe(30);
    expect(p.contraataque.criticoPor).toEqual([]);
    // Desglose: el bruto y el impacto reconstruyen el golpe; el importe central incluye el crítico.
    const d = p.objetivo.desglose;
    expect(d?.bruto).toBe(3);
    expect(d?.impacto).toBe(1);
    expect(d?.suerte).toEqual({ min: 1, max: 1 });
    expect(d?.critico).toEqual({ probabilidad: 1, multiplicador: 1.5 });
    expect(d?.roce?.probabilidad).toBe(0);
    expect(d?.escala).toBe(10);
    expect(d?.central).toBe(45);
    evidence("TC-993", "prevision-v2.json", p);
  });

  it("TC-993 [alternativo] un golpe letal se anuncia seguro y no trae contraataque", () => {
    const s = patchUnit(
      partida(
        CAT2,
        [{ unitId: "unit.soldier", pos: [4, 4] }],
        [{ unitId: "unit.soldier", pos: [4, 5] }],
      ),
      "B1",
      { damage: 35 },
    );
    const p = previewStrike(s, CAT2, {
      attackerId: "A1",
      actionId: "weapon.simpleBlade",
      targetId: "B1",
    });
    if (!p.ok || !p.objetivo) throw new Error("sin previsión");
    expect(p.objetivo.letal).toEqual({ probabilidad: 1, seguro: true, posible: true });
    expect(p.contraataque).toBeNull();
  });
});
