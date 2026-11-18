// DEC-048 «pronóstico de combate y línea de tiempo predictiva» (Ola 2, carril D): lógica pura.
import { describe, expect, it } from "vitest";
import {
  applyAll,
  createRng,
  decide,
  shapeCells,
  unitAt,
  type Cell,
  type Intent,
  type MatchState,
} from "@perfectday/rules-core";
import { costBar } from "../src/game/costBar";
import {
  combatForecast,
  forecastRolls,
  timelineForAction,
  timelineForecast,
  timelinePhrase,
  type ForecastAction,
} from "../src/game/forecast";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

function partida(ejercito: string, seed = 7): MatchState {
  const opts = parseOptions(`?modo=hotseat&semilla=${seed}&ejercito=${ejercito}`);
  return new LocalConnection({
    ...connectionOptions(opts),
    scheduler: manualScheduler(),
  }).getState();
}

interface Escena {
  readonly state: MatchState;
  readonly attackerId: string;
  readonly defenderId: string;
  readonly cell: Cell;
}

/**
 * Duelo preparado: la unidad `atacante` del bando A queda activa y la `defensor` del bando B se coloca
 * en una casilla del alcance de la acción (la más cercana, o la más lejana con `lejos`).
 */
function escena(
  atacante: string,
  defensor: string,
  accion: string,
  o: { lejos?: boolean; danoPrevio?: number; aliado?: boolean } = {},
): Escena {
  const s = partida(`${atacante},${defensor}`);
  const lado = (side: string, unit: string) =>
    s.unitOrder
      .map((id) => s.units[id])
      .find((u) => u?.side === side && u.unitId === `unit.${unit}`);
  const att = lado("A", atacante);
  const def = o.aliado
    ? s.unitOrder.map((id) => s.units[id]).find((u) => u?.side === "A" && u.id !== att?.id)
    : lado("B", defensor);
  const reach = (catalog.weapons[accion] ?? catalog.spells[accion])?.reach;
  if (!att || !def || !reach || !s.active) throw new Error("escena imposible");
  const libres = shapeCells(reach, att.pos, s.map).filter((c) => !unitAt(s, c));
  const cell = o.lejos ? libres.at(-1) : libres[0];
  if (!cell) throw new Error("sin casilla libre en el alcance");
  const state: MatchState = {
    ...s,
    stack: s.stack.filter((a) => !(a.kind === "activation" && a.unitId === att.id)),
    active: { ...s.active, unitId: att.id, turnTime: 0, moved: false },
    units: {
      ...s.units,
      [def.id]: { ...def, pos: cell, damage: o.danoPrevio ?? def.damage },
    },
  };
  return { state, attackerId: att.id, defenderId: def.id, cell };
}

interface Empirico {
  readonly dano: number;
  readonly acierto: number;
  readonly muerte: number;
  readonly contraProb: number;
  readonly contraDano: number;
  readonly min: number;
  readonly max: number;
}

/** Resuelve la intención con el motor real y `n` semillas distintas (generador sfc32 de partida). */
function empirico(e: Escena, intent: Intent, n = 3000): Empirico {
  let dano = 0;
  let aciertos = 0;
  let muertes = 0;
  let contras = 0;
  let contraDano = 0;
  let min = Infinity;
  let max = -Infinity;
  for (let seed = 1; seed <= n; seed++) {
    const r = decide({ ...e.state, rng: createRng(seed * 7919) }, intent, catalog);
    if (!r.ok) throw new Error(`rechazada: ${r.reason}`);
    let d = 0;
    for (const ev of r.events) {
      if (ev.type === "AttackResolved" && ev.defenderId === e.defenderId) d += ev.damage;
      if (ev.type === "SpellEffectResolved" && ev.targetId === e.defenderId)
        d += Math.abs(ev.damageDelta);
      if (ev.type === "CounterAttackResolved") {
        contras += 1;
        contraDano += ev.damage;
      }
      if (ev.type === "UnitDied" && ev.unitId === e.defenderId) muertes += 1;
    }
    dano += d;
    if (d !== 0) aciertos += 1;
    min = Math.min(min, d);
    max = Math.max(max, d);
  }
  return {
    dano: dano / n,
    acierto: aciertos / n,
    muerte: muertes / n,
    contraProb: contras / n,
    contraDano: contraDano / n,
    min,
    max,
  };
}

const cerca = (a: number, b: number, rel = 0.04, abs = 2) =>
  expect(Math.abs(a - b)).toBeLessThanOrEqual(Math.max(abs, rel * Math.abs(b)));

const arma = (actionId: string): ForecastAction => ({ kind: "arma", actionId });
const hechizo = (spellId: string): ForecastAction => ({ kind: "hechizo", spellId });

describe("TC-380 pronóstico de combate frente al motor (lógica pura)", () => {
  it("TC-380 la malla de tiradas es estratificada: cada par recorre las 400 celdas una vez", () => {
    for (const par of [0, 1, 2, 5]) {
      const vistas = new Set<string>();
      for (let i = 0; i < 400; i++) {
        const r = forecastRolls(i, 20, 0, 6);
        vistas.add(`${r[par * 2]}|${r[par * 2 + 1]}`);
        expect(r.every((v) => v >= 0 && v < 1)).toBe(true);
      }
      expect(vistas.size).toBe(400);
    }
    expect(forecastRolls(3, 20, 1, 2)).toHaveLength(5);
  });

  it("TC-380 espada contra lancero: acierto, daño esperado, rango y contraataque coinciden con 3000 resoluciones reales", () => {
    const e = escena("soldier", "lancer", "weapon.blade");
    const f = combatForecast(e.state, catalog, arma("weapon.blade"), e.cell);
    const real = empirico(e, {
      type: "Attack",
      unitId: e.attackerId,
      actionId: "weapon.blade",
      target: e.cell,
    });
    expect(f).not.toBeNull();
    const t = f?.targets[0];
    if (!f || !t) return;
    expect(t.unitId).toBe(e.defenderId);
    cerca(t.expected, real.dano);
    expect(Math.abs(t.hitChance - real.acierto)).toBeLessThanOrEqual(0.03);
    expect(Math.abs(t.killChance - real.muerte)).toBeLessThanOrEqual(0.03);
    // El rango pronosticado (con las tiradas límite) contiene todo lo observado.
    expect(real.min).toBeGreaterThanOrEqual(t.min);
    expect(real.max).toBeLessThanOrEqual(t.max);
    expect(t.pvAfter).toBeGreaterThanOrEqual(Math.max(0, t.pv - t.expected) - 1e-6);
    expect(t.pvAfter).toBeLessThan(t.pv);
    // El lancero, si sobrevive, contraataca con su daga.
    expect(f.counter).not.toBeNull();
    expect(f.counter?.weaponName).toBe(catalog.weapons["weapon.knife"]?.name);
    expect(Math.abs((f.counter?.chance ?? 0) - real.contraProb)).toBeLessThanOrEqual(0.03);
    cerca(f.counter?.expected ?? 0, real.contraDano);
    expect(f.samples).toBe(400);
    evidence("TC-380", "espada-vs-lancero.json", { pronostico: f, motor: real });
  });

  it("TC-380 el pronóstico es determinista y no altera el estado", () => {
    const e = escena("soldier", "soldier", "weapon.blade");
    const antes = JSON.stringify(e.state);
    const a = combatForecast(e.state, catalog, arma("weapon.blade"), e.cell);
    const b = combatForecast(e.state, catalog, arma("weapon.blade"), e.cell);
    expect(a).toEqual(b);
    expect(JSON.stringify(e.state)).toBe(antes);
  });
});

describe("TC-381 pronóstico: caminos alternativos (lógica pura)", () => {
  it("TC-381 [alternativo] arco a distancia: el objetivo no contraataca", () => {
    const e = escena("archer", "soldier", "weapon.bow", { lejos: true });
    const f = combatForecast(e.state, catalog, arma("weapon.bow"), e.cell);
    const real = empirico(e, {
      type: "Attack",
      unitId: e.attackerId,
      actionId: "weapon.bow",
      target: e.cell,
    });
    expect(real.contraProb).toBe(0);
    expect(f?.counter).toBeNull();
    cerca(f?.targets[0]?.expected ?? -1, real.dano);
    evidence("TC-381", "arco-sin-contraataque.json", { pronostico: f, motor: real });
  });

  it("TC-381 [alternativo] golpe letal: muere seguro, le quedan 0 PV y no hay contraataque", () => {
    const base = escena("soldier", "soldier", "weapon.blade");
    const max = base.state.units[base.defenderId]?.maxPv ?? 0;
    const e = escena("soldier", "soldier", "weapon.blade", { danoPrevio: max - 1 });
    const f = combatForecast(e.state, catalog, arma("weapon.blade"), e.cell);
    const real = empirico(e, {
      type: "Attack",
      unitId: e.attackerId,
      actionId: "weapon.blade",
      target: e.cell,
    });
    const t = f?.targets[0];
    expect(t?.pv).toBe(1);
    expect(t?.killChance).toBe(1);
    expect(real.muerte).toBe(1);
    expect(t?.pvAfter).toBe(0);
    expect(t?.pvAfterMax).toBe(0);
    expect(f?.counter).toBeNull();
    expect(real.contraProb).toBe(0);
    evidence("TC-381", "golpe-letal.json", { pronostico: f, motor: real });
  });

  it("TC-381 [alternativo] hechizo de daño: incluye la probabilidad de fallo del hechizo y coincide con el motor", () => {
    const e = escena("mage", "soldier", "spell.magic_missile");
    const f = combatForecast(e.state, catalog, hechizo("spell.magic_missile"), e.cell);
    const real = empirico(e, {
      type: "Cast",
      unitId: e.attackerId,
      spellId: "spell.magic_missile",
      target: e.cell,
    });
    const t = f?.targets[0];
    expect(f?.kind).toBe("hechizo");
    expect(f?.failChance).toBeCloseTo(catalog.spells["spell.magic_missile"]?.failChance ?? -1, 5);
    expect(f?.counter).toBeNull();
    expect(t?.min).toBe(0); // cuando el hechizo falla no hace nada
    cerca(t?.expected ?? -1, real.dano);
    expect(Math.abs((t?.hitChance ?? 0) - real.acierto)).toBeLessThanOrEqual(0.03);
    evidence("TC-381", "proyectil-magico.json", { pronostico: f, motor: real });
  });

  it("TC-381 [alternativo] hechizo de cura sobre un aliado herido: cura, no daña ni mata", () => {
    const e = escena("healer", "soldier", "spell.heal", { aliado: true, danoPrevio: 60 });
    const f = combatForecast(e.state, catalog, hechizo("spell.heal"), e.cell);
    const t = f?.targets[0];
    expect(t?.heal).toBe(true);
    expect(t?.killChance).toBe(0);
    expect(t?.pvAfter ?? 0).toBeGreaterThan(t?.pv ?? Infinity);
    expect(t?.pvAfterMax ?? Infinity).toBeLessThanOrEqual(t?.maxPv ?? 0);
    evidence("TC-381", "cura.json", { pronostico: f });
  });

  it("TC-381 [alternativo] arma con estado y ataque preparado", () => {
    const e = escena("assassin", "soldier", "weapon.poisoned_knife");
    const f = combatForecast(e.state, catalog, arma("weapon.poisoned_knife"), e.cell);
    expect(f?.targets[0]?.states.map((s) => s.name)).toEqual([
      catalog.states["state.poisoned"]?.name,
    ]);
    const g = escena("goliath", "soldier", "weapon.axe");
    const p = combatForecast(g.state, catalog, arma("weapon.axe"), g.cell);
    const prep = catalog.weapons["weapon.axe"]?.preparationUt ?? 0;
    expect(p?.preparedUt).toBe((g.state.active?.startedAt ?? 0) + prep);
    expect(p?.targets[0]?.expected).toBe(0);
    expect(p?.counter).toBeNull();
  });

  it("TC-381 [alternativo] sin objetivo válido no hay pronóstico", () => {
    const e = escena("soldier", "soldier", "weapon.blade");
    const att = e.state.units[e.attackerId];
    if (!att) throw new Error("sin atacante");
    // Casilla vacía al alcance, casilla fuera de alcance, arma ajena y partida sin activación.
    const vacia = shapeCells(
      catalog.weapons["weapon.blade"]?.reach ?? { kind: "cross", min: 1, max: 1 },
      att.pos,
      e.state.map,
    ).find((c) => !unitAt(e.state, c));
    if (vacia) expect(combatForecast(e.state, catalog, arma("weapon.blade"), vacia)).toBeNull();
    const lejos: Cell = [e.state.map.width - 1, e.state.map.height - 1];
    expect(combatForecast(e.state, catalog, arma("weapon.blade"), lejos)).toBeNull();
    expect(combatForecast(e.state, catalog, arma("weapon.bow"), e.cell)).toBeNull();
    expect(combatForecast(e.state, catalog, arma("weapon.inexistente"), e.cell)).toBeNull();
    expect(
      combatForecast({ ...e.state, active: null }, catalog, arma("weapon.blade"), e.cell),
    ).toBeNull();
  });
});

describe("TC-382 línea de tiempo predictiva (lógica pura)", () => {
  const puestoReal = (s: MatchState, unitId: string) => {
    const i = s.stack.findIndex((a) => a.kind === "activation" && a.unitId === unitId);
    const acts = s.stack.filter((a) => a.kind === "activation");
    return {
      index: i,
      ut: s.stack[i]?.ut,
      place: acts.findIndex((a) => a.unitId === unitId) + 1,
      of: acts.length,
    };
  };

  it("TC-382 el puesto previsto coincide con la pila real tras esperar, terminar y atacar", () => {
    const e = escena("soldier", "lancer", "weapon.blade");
    const casos: [Parameters<typeof timelineForAction>[2], Intent][] = [
      [{ kind: "esperar" }, { type: "Wait", unitId: e.attackerId }],
      [{ kind: "terminar" }, { type: "EndActivation", unitId: e.attackerId }],
      [
        { kind: "arma", actionId: "weapon.blade" },
        { type: "Attack", unitId: e.attackerId, actionId: "weapon.blade", target: e.cell },
      ],
    ];
    const salida: unknown[] = [];
    let exactos = 0;
    for (const [accion, intent] of casos) {
      const t = timelineForAction(e.state, catalog, accion);
      if (!t) throw new Error("caso imposible");
      for (let seed = 1; seed <= 40; seed++) {
        const r = decide({ ...e.state, rng: createRng(seed) }, intent, catalog);
        if (!r.ok) throw new Error("caso imposible");
        const real = puestoReal(applyAll(e.state, r.events), e.attackerId);
        const previsto = { index: t.index, ut: t.nextUt, place: t.place, of: t.of };
        if (r.events.some((ev) => ev.type === "UnitDied")) {
          // Una baja purga sus sucesos de la pila: el puesto real solo puede ser igual o anterior.
          if (real.index >= 0) {
            expect(real.ut).toBe(t.nextUt);
            expect(real.place).toBeLessThanOrEqual(t.place);
          }
          continue;
        }
        exactos += 1;
        expect(previsto).toEqual(real);
        expect(timelinePhrase(t)).toBe(
          `actuarás de nuevo en UT ${real.ut} (puesto ${real.place} de ${real.of})`,
        );
        if (seed === 1) salida.push({ accion, previsto: t, real });
      }
    }
    expect(exactos).toBeGreaterThan(80);
    // El pronóstico de combate lleva la misma línea de tiempo que la barra de coste.
    const f = combatForecast(e.state, catalog, arma("weapon.blade"), e.cell);
    expect(f?.timeline).toEqual(timelineForAction(e.state, catalog, casos[2]?.[0] ?? null));
    evidence("TC-382", "puestos.json", salida);
  });

  it("TC-382 con empate de UT entra detrás de los sucesos normales y delante de los fines de estado", () => {
    const e = escena("soldier", "soldier", "weapon.blade");
    const ut = e.state.stack[1]?.ut ?? 0;
    const t = timelineForecast(e.state, e.attackerId, ut);
    const mismos = e.state.stack.filter((a) => a.ut <= ut && (a.ut < ut || a.prio === 0)).length;
    expect(t.index).toBe(mismos);
    const s2 = {
      ...e.state,
      stack: e.state.stack.map((a, i) => (i === 1 ? { ...a, prio: 1 } : a)),
    } as MatchState;
    expect(timelineForecast(s2, e.attackerId, ut).index).toBeLessThan(t.index);
  });

  it("TC-382 [alternativo] sin acción o con una acción imposible no hay fila fantasma; mover es provisional", () => {
    const e = escena("soldier", "soldier", "weapon.blade");
    expect(timelineForAction(e.state, catalog, null)).toBeNull();
    expect(
      timelineForAction(e.state, catalog, { kind: "arma", actionId: "weapon.nada" }),
    ).toBeNull();
    expect(
      timelineForAction({ ...e.state, active: null }, catalog, { kind: "esperar" }),
    ).toBeNull();
    const libre = partida("soldier,soldier");
    const mover = timelineForAction(libre, catalog, { kind: "mover" });
    const vista = costBar(libre, catalog, { kind: "mover" });
    expect(vista?.preview).not.toBeNull();
    expect(mover?.nextUt).toBe((vista?.startedAt ?? 0) + (vista?.preview ?? 0));
    // Más caro, más tarde: nunca adelanta al puesto de «esperar».
    const esperar = timelineForAction(libre, catalog, { kind: "esperar" });
    expect(mover?.index ?? 0).toBeGreaterThanOrEqual(esperar?.index ?? 0);
  });
});
