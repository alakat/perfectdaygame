// Ola 5 (DEC-122): la intención enemiga tiene en cuenta lo que pasa en la pila ANTES de que el rival actúe (efectos de
// estado como el veneno, fin de estados y ataques preparados), calculado por el núcleo (`stateAtActivation`).
// TC-1302: veneno en el rival (puede caer antes de actuar) y en su objetivo (la vida al golpear ya lo descuenta).
// TC-1303: la intención sigue siendo la decisión real también cuando hay sucesos entre medias (amplía TC-1006).
import { describe, expect, it } from "vitest";
import { rulesetById, withRuleset, type Catalog } from "@perfectday/content";
import {
  advance,
  applyAll,
  decide,
  initMatch,
  stateAtActivation,
  step,
  type DomainEvent,
  type MatchState,
} from "@perfectday/rules-core";
import {
  chooseIntent,
  mirrorArmies,
  planIntent,
  profileById,
  PROFILE_IDS,
  type Evaluator,
} from "../src";
import { evidence, migratedCatalog, originalMap } from "./support";

const V1 = migratedCatalog();
const V2 = withRuleset(V1, rulesetById("v2"));
const map = originalMap(V1);
const ARMY = ["unit.soldier", "unit.archer", "unit.mage", "unit.goliath", "unit.healer"];
const VENENO = "state.poisoned";

/** Soldado de A en (5,4) junto al soldado de B en (5,3): B golpea sin moverse. Le toca a A. */
function duelo(catalog: Catalog): { s: MatchState; a: string; b: string } {
  const armies = [
    { side: "A" as const, units: [{ unitId: "unit.soldier", rank: 1, pos: [5, 4] as const }] },
    { side: "B" as const, units: [{ unitId: "unit.soldier", rank: 1, pos: [5, 3] as const }] },
  ];
  const init = initMatch(catalog, map, armies, 7);
  const s = applyAll(init.state, advance(init.state, catalog));
  const a = Object.values(s.units).find((u) => u.side === "A");
  const b = Object.values(s.units).find((u) => u.side === "B");
  if (!a || !b || !s.active) throw new Error("escena");
  // Le toca a A; B, pendiente en la pila 5 UT más tarde.
  const conA: MatchState = {
    ...s,
    active: { ...s.active, unitId: a.id },
    stack: s.stack
      .filter((x) => !(x.kind === "activation" && x.unitId === a.id))
      .map((x) => (x.kind === "activation" ? { ...x, ut: s.time + 5 } : x)),
  };
  return { s: conA, a: a.id, b: b.id };
}

/** Aplica veneno a `id` con su primer efecto en la UT `tick` (antes de la activación de B). */
function envenenar(s: MatchState, catalog: Catalog, id: string, tick: number): MatchState {
  const def = catalog.states[VENENO];
  if (!def) throw new Error("sin veneno");
  return applyAll(s, [
    {
      type: "StateApplied",
      targetId: id,
      stateId: VENENO,
      instanceId: `st-${s.nextInstance}`,
      ut: s.time,
      endsAt: s.time + def.durationUt,
      modifiers: def.modifiers,
      firstTickUt: tick,
      replacedInstanceId: null,
    },
  ]);
}

const utDe = (s: MatchState, id: string) =>
  s.stack.find((x) => x.kind === "activation" && x.unitId === id)?.ut ?? 0;

describe("TC-1302 la intención descuenta lo que pasa antes de que el rival actúe (veneno)", () => {
  for (const [nombre, cat] of [
    ["v2", V2],
    ["v1", V1],
  ] as const) {
    it(`TC-1302 (${nombre}) el objetivo envenenado llega con menos vida: el golpe previsto parte de ella`, () => {
      const { s, a, b } = duelo(cat);
      const ut = utDe(s, b);
      const env = envenenar(s, cat, a, ut - 2);
      const antes = env.units[a];
      if (!antes) throw new Error("sin A");
      const pvAhora = antes.maxPv - antes.damage;
      // El núcleo: el estado al empezar la activación de B ya lleva el tick del veneno de A.
      const alActuar = stateAtActivation(env, cat, b);
      const tras = alActuar?.units[a];
      if (!tras) throw new Error("sin estado");
      expect(tras.maxPv - tras.damage).toBeLessThan(pvAhora);
      expect(alActuar?.active?.unitId).toBe(b);
      // La intención: golpea a A, y la vida de A en la previsión es la de después del veneno.
      const plan = planIntent(env, cat, b);
      expect(plan?.tipo).toBe("golpe");
      expect(plan?.objetivoId).toBe(a);
      expect(plan?.prevision?.objetivo?.pv).toBe(tras.maxPv - tras.damage);
      // Planificar no cambia el estado de partida.
      expect(env.units[a]?.damage).toBe(antes.damage);
      evidence("TC-1302", `objetivo-envenenado-${nombre}.json`, {
        pvAhora,
        pvAlActuar: tras.maxPv - tras.damage,
        plan,
      });
    });
  }

  it("TC-1302 el rival que cae por su veneno antes de actuar no golpea: su intención es «cae»", () => {
    const { s, a, b } = duelo(V2);
    const ut = utDe(s, b);
    const bu = s.units[b];
    if (!bu) throw new Error("sin B");
    // Le queda 1 PV y el veneno actúa antes de su turno.
    const casi: MatchState = {
      ...s,
      units: { ...s.units, [b]: { ...bu, damage: bu.maxPv - 1 } },
    };
    const env = envenenar(casi, V2, b, ut - 2);
    const plan = planIntent(env, V2, b);
    expect(plan).toMatchObject({ unitId: b, tipo: "cae", objetivoId: null, prevision: null });
    expect(plan?.ut).toBe(ut);
    // Sin veneno, golpearía a A.
    expect(planIntent(casi, V2, b)?.objetivoId).toBe(a);
    evidence("TC-1302", "rival-cae-antes.json", { plan });
  });

  it("TC-1302 [alternativo] sin nada en la pila antes de su turno, el estado al actuar es el de ahora con su activación", () => {
    const { s, b } = duelo(V2);
    const alActuar = stateAtActivation(s, V2, b);
    expect(alActuar?.active?.unitId).toBe(b);
    for (const id of Object.keys(s.units))
      expect(alActuar?.units[id]?.damage).toBe(s.units[id]?.damage);
    // Ya activa: el estado tal cual. Sin activación pendiente: null.
    if (!alActuar) throw new Error("sin estado");
    expect(stateAtActivation(alActuar, V2, b)).toBe(alActuar);
    expect(stateAtActivation(s, V2, "Z9")).toBeNull();
  });
});

interface Accion {
  readonly mueveA: readonly [number, number] | null;
  readonly actionId: string | null;
  readonly objetivo: readonly [number, number] | null;
}

/** Lo que hace de verdad la unidad activa en su activación y la vida de su objetivo justo antes del golpe. */
function activacionReal(s: MatchState, catalog: Catalog, evals: readonly Evaluator[]) {
  const id = s.active?.unitId;
  let mueveA: Accion["mueveA"] = null;
  let accion: Accion | null = null;
  let pvObjetivo: number | null = null;
  let cerrada = false;
  while (s.status === "playing" && s.active?.unitId === id && !cerrada) {
    const intent = chooseIntent(s, catalog, evals);
    if (!accion && (intent.type === "Attack" || intent.type === "Cast")) {
      const t = Object.values(s.units).find(
        (u) => u.alive && u.pos[0] === intent.target[0] && u.pos[1] === intent.target[1],
      );
      pvObjetivo = t ? t.maxPv - t.damage : null;
    }
    const r = step(s, intent, catalog);
    if (!r.ok) throw new Error(r.reason);
    cerrada = r.events.some((e) => e.type === "ActivationEnded" && e.unitId === id);
    if (intent.type === "Move") mueveA = intent.to;
    if (!accion && (intent.type === "Attack" || intent.type === "Cast"))
      accion = {
        mueveA,
        actionId: intent.type === "Attack" ? intent.actionId : intent.spellId,
        objetivo: intent.target,
      };
    s = r.state;
  }
  return { accion: accion ?? { mueveA, actionId: null, objetivo: null }, pvObjetivo, state: s };
}

/**
 * Como TC-1006, pero solo las activaciones de B con sucesos ENTRE MEDIAS (efectos de estado, fin de estados o ataques
 * preparados entre el cierre de A y el inicio de B): la intención calculada antes coincide con lo que hace B, y la
 * vida de su objetivo en la previsión es la que tiene al recibir el golpe.
 */
function comparar(catalog: Catalog, seeds: readonly number[], perfil: readonly Evaluator[]) {
  const filas: { seed: number; ut: number; unidad: string; sucesos: string[]; ok: boolean }[] = [];
  for (const seed of seeds) {
    const init = initMatch(catalog, map, mirrorArmies(map, ARMY), seed);
    let s = applyAll(init.state, advance(init.state, catalog));
    let guard = 0;
    while (s.status === "playing" && guard++ < 400) {
      const activa = s.active ? s.units[s.active.unitId] : undefined;
      if (!activa) break;
      if (activa.side === "B") {
        s = activacionReal(s, catalog, perfil).state;
        continue;
      }
      const intent = chooseIntent(s, catalog);
      const r = decide(s, intent, catalog);
      if (!r.ok) throw new Error(r.reason);
      const tras = applyAll(s, r.events);
      const more: readonly DomainEvent[] = advance(tras, catalog);
      const siguiente = applyAll(tras, more);
      const empieza = more.at(-1)?.type === "ActivationStarted" ? more.at(-1) : null;
      const quien =
        empieza?.type === "ActivationStarted" ? siguiente.units[empieza.unitId] : undefined;
      if (empieza && more.length > 1 && quien?.side === "B" && tras.active === null) {
        const plan = planIntent(tras, catalog, quien.id, perfil);
        if (!plan) throw new Error("sin intención");
        const real = activacionReal(siguiente, catalog, perfil);
        const planA: Accion = {
          mueveA: plan.mueveA,
          actionId: plan.actionId,
          objetivo: plan.objetivo,
        };
        const ok =
          JSON.stringify(planA) === JSON.stringify(real.accion) &&
          (plan.prevision?.objetivo == null ||
            real.pvObjetivo === null ||
            plan.prevision.objetivo.pv === real.pvObjetivo);
        filas.push({
          seed,
          ut: siguiente.time,
          unidad: quien.id,
          sucesos: more.slice(0, -1).map((e) => e.type),
          ok,
        });
      }
      s = siguiente;
    }
  }
  return filas;
}

describe("TC-1303 la intención es la decisión real también con sucesos antes del turno del rival", () => {
  it("TC-1303 con efectos de estado y ataques preparados entre medias, plan = decisión real y vida del objetivo = la del golpe (v2 y v1)", () => {
    const resumen: Record<string, { comparadas: number; distintas: number }> = {};
    let total = 0;
    for (const [nombre, cat] of [
      ["v2", V2],
      ["v1", V1],
    ] as const) {
      for (const pid of PROFILE_IDS) {
        const filas = comparar(cat, [3, 5, 8, 11, 13], profileById(pid).evaluators);
        const distintas = filas.filter((f) => !f.ok);
        resumen[`${nombre}-${pid}`] = { comparadas: filas.length, distintas: distintas.length };
        total += filas.length;
        expect(distintas, `${nombre} ${pid}`).toEqual([]);
      }
    }
    expect(total).toBeGreaterThan(10);
    evidence("TC-1303", "resumen.json", { total, resumen });
  }, 180_000);
});
