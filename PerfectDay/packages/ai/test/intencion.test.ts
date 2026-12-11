// D-5 (DEC-098, propuesta): intención enemiga. TC-1006: la intención es la decisión real de la IA (misma función,
// mismos evaluadores) y su daño, el de la previsión del núcleo. TC-1007: caminos alternativos y de error.
import { describe, expect, it } from "vitest";
import { rulesetById, withRuleset, type Catalog } from "@perfectday/content";
import {
  advance,
  applyAll,
  decide,
  initMatch,
  step,
  type DomainEvent,
  type MatchState,
} from "@perfectday/rules-core";
import {
  chooseIntent,
  mirrorArmies,
  planIntent,
  planIntents,
  profileById,
  PROFILE_IDS,
  type Evaluator,
  type IntencionRival,
} from "../src";
import { evidence, migratedCatalog, originalMap } from "./support";

const V1 = migratedCatalog();
const V2 = withRuleset(V1, rulesetById("v2"));
const map = originalMap(V1);
const ARMY = ["unit.soldier", "unit.archer", "unit.mage", "unit.goliath", "unit.healer"];

interface Accion {
  readonly mueveA: readonly [number, number] | null;
  readonly actionId: string | null;
  readonly objetivo: readonly [number, number] | null;
  readonly dano: number | null;
}

/** Lo que hace de verdad la unidad activa de la IA en su activación (a partir de `s`, en la que ya le toca). */
function activacionReal(
  s: MatchState,
  catalog: Catalog,
  evals: readonly Evaluator[],
): { accion: Accion; state: MatchState; events: DomainEvent[] } {
  const id = s.active?.unitId;
  let mueveA: Accion["mueveA"] = null;
  let accion: Accion | null = null;
  const events: DomainEvent[] = [];
  let cerrada = false;
  while (s.status === "playing" && s.active?.unitId === id && !cerrada) {
    const intent = chooseIntent(s, catalog, evals);
    const r = step(s, intent, catalog);
    if (!r.ok) throw new Error(r.reason);
    events.push(...r.events);
    // Una sola activación: si al cerrarla le vuelve a tocar, eso ya es otra.
    cerrada = r.events.some((e) => e.type === "ActivationEnded" && e.unitId === id);
    if (intent.type === "Move") mueveA = intent.to;
    if (!accion && (intent.type === "Attack" || intent.type === "Cast")) {
      const golpe = r.events.find(
        (e) =>
          (e.type === "AttackResolved" && e.attackerId === id) ||
          e.type === "PreparedAttackQueued" ||
          (e.type === "SpellEffectResolved" && e.casterId === id),
      );
      accion = {
        mueveA,
        actionId: intent.type === "Attack" ? intent.actionId : intent.spellId,
        objetivo: intent.target,
        dano:
          golpe?.type === "AttackResolved"
            ? golpe.damage
            : golpe?.type === "SpellEffectResolved"
              ? golpe.damageDelta
              : null,
      };
    }
    s = r.state;
  }
  return {
    accion: accion ?? { mueveA, actionId: null, objetivo: null, dano: null },
    state: s,
    events,
  };
}

const comoAccion = (i: IntencionRival): Accion => ({
  mueveA: i.mueveA,
  actionId: i.actionId,
  objetivo: i.objetivo,
  dano: null,
});

/**
 * Juega partidas IA contra IA y, cada vez que una unidad de B va a empezar su activación SIN ningún otro suceso
 * entre medias (ni efectos de estado ni ataques preparados), compara la intención calculada justo antes (con la
 * unidad aún pendiente) con lo que hace de verdad.
 */
function comparar(catalog: Catalog, seeds: readonly number[], perfil: readonly Evaluator[]) {
  const filas: {
    seed: number;
    ut: number;
    unidad: string;
    plan: Accion;
    real: Accion;
    danoPrevisto: number | null;
  }[] = [];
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
      // Turno de A: actúa y, al cerrar, mira quién empieza.
      const intent = chooseIntent(s, catalog);
      const r = decide(s, intent, catalog);
      if (!r.ok) throw new Error(r.reason);
      const tras = applyAll(s, r.events);
      const more = advance(tras, catalog);
      const siguiente = applyAll(tras, more);
      const empieza = more.length === 1 && more[0]?.type === "ActivationStarted" ? more[0] : null;
      const quien = empieza ? siguiente.units[empieza.unitId] : undefined;
      if (empieza && quien?.side === "B" && tras.active === null) {
        const plan = planIntent(tras, catalog, quien.id, perfil);
        if (!plan) throw new Error("sin intención");
        const real = activacionReal(siguiente, catalog, perfil).accion;
        filas.push({
          seed,
          ut: siguiente.time,
          unidad: quien.id,
          plan: comoAccion(plan),
          real: { ...real, dano: null },
          danoPrevisto: plan.prevision?.objetivo?.min ?? null,
        });
        if (plan.prevision?.objetivo && real.dano !== null && plan.tipo === "golpe") {
          const o = plan.prevision.objetivo;
          // El daño real cae dentro de la previsión (con v2, exactamente la cifra prevista).
          expect(real.dano).toBeGreaterThanOrEqual(o.min);
          expect(real.dano).toBeLessThanOrEqual(o.max);
          if (catalog === V2) expect(real.dano).toBe(o.min);
        }
      }
      s = siguiente;
    }
  }
  return filas;
}

describe("D-5 intención enemiga (DEC-098 propuesta)", () => {
  it("TC-1006 la intención es la decisión real de la IA, con el daño previsto por el núcleo (v2 y v1, todos los perfiles)", () => {
    const resumen: Record<string, { comparadas: number; distintas: number }> = {};
    for (const [nombre, cat] of [
      ["v2", V2],
      ["v1", V1],
    ] as const) {
      for (const pid of PROFILE_IDS) {
        const filas = comparar(cat, [3, 5, 8], profileById(pid).evaluators);
        const distintas = filas.filter((f) => JSON.stringify(f.plan) !== JSON.stringify(f.real));
        resumen[`${nombre}-${pid}`] = { comparadas: filas.length, distintas: distintas.length };
        if (pid === "equilibrada")
          evidence("TC-1006", `intenciones-${nombre}.json`, filas.slice(0, 40));
        expect(filas.length, `${nombre} ${pid}`).toBeGreaterThan(5);
        expect(distintas, `${nombre} ${pid}`).toEqual([]);
      }
    }
    evidence("TC-1006", "resumen.json", resumen);
  }, 120_000);

  it("TC-1006 con v2 el daño de la intención es una sola cifra y planIntents sigue el orden de la pila", () => {
    const init = initMatch(V2, map, mirrorArmies(map, ARMY), 3);
    let s = applyAll(init.state, advance(init.state, V2));
    // Avanza hasta que haya algún golpe previsto.
    let planes: IntencionRival[] = [];
    for (let k = 0; k < 200 && s.status === "playing"; k++) {
      planes = planIntents(s, V2, { B: profileById("equilibrada").evaluators });
      if (planes.some((p) => p.tipo === "golpe")) break;
      const r = step(s, chooseIntent(s, V2), V2);
      if (!r.ok) throw new Error(r.reason);
      s = r.state;
    }
    const golpe = planes.find((p) => p.tipo === "golpe");
    expect(golpe?.prevision?.objetivo).toBeTruthy();
    const o = golpe?.prevision?.objetivo;
    expect(o?.min).toBe(o?.max);
    expect(planes.every((p) => s.units[p.unitId]?.side === "B")).toBe(true);
    const orden = planes.map((p) =>
      s.active?.unitId === p.unitId
        ? -1
        : s.stack.findIndex((a) => a.kind === "activation" && a.unitId === p.unitId),
    );
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
    evidence("TC-1006", "planes-v2.json", { ut: s.time, planes });
  });
});

/** Soldado de A en (5,5); soldado de B en (5,3), a dos casillas: B tiene que moverse para golpear. */
function cara(catalog: Catalog): MatchState {
  const armies = [
    { side: "A" as const, units: [{ unitId: "unit.soldier", rank: 1, pos: [5, 5] as const }] },
    {
      side: "B" as const,
      units: [
        { unitId: "unit.soldier", rank: 1, pos: [5, 3] as const },
        { unitId: "unit.healer", rank: 1, pos: [2, 1] as const },
      ],
    },
  ];
  const init = initMatch(catalog, map, armies, 7);
  return applyAll(init.state, advance(init.state, catalog));
}

describe("D-5 intención enemiga: caminos alternativos (DEC-098 propuesta)", () => {
  it("TC-1007 se mueve y golpea; si el jugador se aleja, la intención cambia; sin activación o caída, no hay intención", () => {
    const s = cara(V2);
    const a = Object.values(s.units).find((u) => u.side === "A");
    const b = Object.values(s.units).find((u) => u.side === "B" && u.unitId === "unit.soldier");
    if (!a || !b) throw new Error("escena");
    // Que le toque a A (para planificar a B desde fuera de su turno).
    if (!s.active) throw new Error("sin activa");
    const conA: MatchState = { ...s, active: { ...s.active, unitId: a.id } };
    const plan = planIntent(conA, V2, b.id);
    expect(plan?.tipo).toBe("golpe");
    expect(plan?.mueveA).not.toBeNull();
    expect(plan?.objetivoId).toBe(a.id);
    expect(plan?.prevision?.objetivo?.unitId).toBe(a.id);

    // El jugador se aleja (mueve A lejos): la intención pasa a ser acercarse, sin objetivo.
    const lejos: MatchState = {
      ...conA,
      units: { ...conA.units, [a.id]: { ...a, pos: [9, 9] } },
    };
    const plan2 = planIntent(lejos, V2, b.id);
    expect(plan2?.objetivoId).toBeNull();
    expect(plan2?.tipo).toBe("acercarse");
    expect(plan2?.mueveA).not.toBeNull();

    // Caída, inexistente, partida terminada: sin intención.
    const caida: MatchState = { ...conA, units: { ...conA.units, [b.id]: { ...b, alive: false } } };
    expect(planIntent(caida, V2, b.id)).toBeNull();
    expect(planIntent(conA, V2, "Z9")).toBeNull();
    expect(planIntent({ ...conA, status: "ended" }, V2, b.id)).toBeNull();
    expect(
      planIntents({ ...conA, status: "ended" }, V2, { B: profileById(null).evaluators }),
    ).toEqual([]);
    // Sin activación pendiente (fuera de la pila): sin intención.
    const sinPila: MatchState = {
      ...conA,
      stack: conA.stack.filter((x) => !(x.kind === "activation" && x.unitId === b.id)),
    };
    expect(planIntent(sinPila, V2, b.id)).toBeNull();
    // Un bando sin IA no se planifica.
    expect(planIntents(conA, V2, {}).length).toBe(0);
    // Planificar no cambia el estado.
    expect(conA.units[b.id]?.pos).toEqual(b.pos);
    evidence("TC-1007", "alternativos.json", { plan, plan2 });
  });

  it("TC-1007 [error] sin objetivo alcanzable ni casilla mejor, espera; el curandero con un aliado herido cura", () => {
    const s = cara(V2);
    const a = Object.values(s.units).find((u) => u.side === "A");
    const b = Object.values(s.units).find((u) => u.side === "B" && u.unitId === "unit.soldier");
    const h = Object.values(s.units).find((u) => u.unitId === "unit.healer");
    if (!a || !b || !h) throw new Error("escena");
    if (!s.active) throw new Error("sin activa");
    const conA: MatchState = { ...s, active: { ...s.active, unitId: a.id } };
    // Sin enemigos vivos a los que acercarse ni golpear, el plan es esperar (no moverse por moverse).
    const sola: MatchState = {
      ...conA,
      units: { ...conA.units, [a.id]: { ...a, alive: false } },
    };
    // Sin enemigos la partida seguiría «playing» en este estado fabricado: la IA solo puede cerrar.
    expect(planIntent(sola, V2, b.id)?.tipo).toBe("esperar");
    // Curandero prudente con el soldado de B herido al lado: su intención es curarle.
    const herido: MatchState = {
      ...conA,
      units: {
        ...conA.units,
        [b.id]: { ...b, pos: [2, 2], damage: 10 },
        [h.id]: { ...h, pos: [2, 1] },
      },
    };
    const cura = planIntent(herido, V2, h.id, profileById("prudente").evaluators);
    expect(cura?.tipo).toBe("cura");
    expect(cura?.objetivoId).toBe(b.id);
    expect(cura?.prevision?.objetivo?.cura).toBe(true);
    evidence("TC-1007", "espera-y-cura.json", { cura });
  });
});
