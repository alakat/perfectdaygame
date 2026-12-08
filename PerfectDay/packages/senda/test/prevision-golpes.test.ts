/**
 * Previsión de golpes en La Senda (DEC-095): TC-948. La previsión del núcleo acota al motor con el catálogo de una
 * batalla de la senda (armas rivales, luz, enseñanzas) y `strikeSources` lleva al desglose el origen de cada punto
 * de atributo (rango, cicatriz, reliquia, aflicción, afinidad de luz y modificador de batalla).
 */
import { describe, expect, it } from "vitest";
import { ATTRS } from "@perfectday/content";
import {
  advance,
  applyAll,
  createRng,
  decide,
  initMatch,
  previewStrike,
  type Intent,
  type MatchState,
  type PrevisionGolpe,
} from "@perfectday/rules-core";
import {
  applyInitialPv,
  battleSetup,
  strikeSources,
  type BattleSetup,
  type RunState,
} from "../src";
import { newRun, toBattle } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

function partida(setup: BattleSetup): MatchState {
  const init = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
  const s = applyInitialPv(init.state, setup);
  return applyAll(s, advance(s, setup.catalog));
}

/** Da la activación a una unidad (como el andamiaje de rules-core). */
function conTurno(state: MatchState, unitId: string): MatchState {
  return {
    ...state,
    stack: state.stack.filter((a) => !(a.kind === "activation" && a.unitId === unitId)),
    active: {
      unitId,
      startedAt: state.time,
      turnTime: 0,
      moved: false,
      chargeTries: 0,
      chargeSteps: 0,
    },
  };
}

/** Acerca a las rivales a la compañía para que haya golpes que prever (las casillas libres junto a cada propia). */
function apinar(state: MatchState): MatchState {
  const ocupadas = new Set(
    state.unitOrder.map((id) => state.units[id]?.pos.join(",")).filter((x) => x !== undefined),
  );
  const propias = state.unitOrder.filter((id) => state.units[id]?.side === "A");
  const rivales = state.unitOrder.filter((id) => state.units[id]?.side === "B");
  const units = { ...state.units };
  let k = 0;
  for (const rid of rivales) {
    const ancla = units[propias[k % propias.length] ?? ""];
    k++;
    const r = units[rid];
    if (!ancla || !r) continue;
    const dist = 1 + (k % 3);
    for (const [dx, dy] of [
      [dist, 0],
      [-dist, 0],
      [0, dist],
      [0, -dist],
      [1, 1],
      [-1, -1],
    ] as const) {
      const c = [ancla.pos[0] + dx, ancla.pos[1] + dy] as const;
      const dentro = c[0] >= 0 && c[1] >= 0 && c[0] < state.map.width && c[1] < state.map.height;
      const t = state.map.terrain[c[1]]?.[c[0]];
      if (!dentro || ocupadas.has(c.join(",")) || !t) continue;
      ocupadas.delete(r.pos.join(","));
      ocupadas.add(c.join(","));
      units[rid] = { ...r, pos: c };
      break;
    }
  }
  return { ...state, units };
}

describe("TC-948 previsión de golpes con el catálogo y los ajustes de La Senda", () => {
  it("TC-948 con armas y hechizos rivales de la senda, el motor cae siempre dentro de la previsión", () => {
    const cuenta = {
      previsiones: 0,
      resoluciones: 0,
      golpes: 0,
      rivales: 0,
      acciones: new Set<string>(),
    };
    for (let seed = 1; seed <= 14; seed++) {
      const company = ["guardia", "cazadores", "circulo"][seed % 3] ?? "guardia";
      // Luces distintas: de noche cambian alcances y afinidades (catálogo derivado).
      const luz = (["dia", "crepusculo", "noche"] as const)[seed % 3] ?? "dia";
      const run = conLuz(toBattle(ctx, newRun(ctx, seed, company)), luz);
      const setup = battleSetup(ctx, run);
      const s = apinar(partida(setup));
      for (const id of s.unitOrder) {
        const u = s.units[id];
        if (!u?.alive) continue;
        for (const actionId of setup.catalog.units[u.unitId]?.actions ?? []) {
          const arma = setup.catalog.weapons[actionId] !== undefined;
          if (arma && (setup.catalog.weapons[actionId]?.preparationUt ?? 0) > 0) continue;
          let probados = 0;
          for (const tid of s.unitOrder) {
            if (probados >= 3) break;
            const t = s.units[tid];
            if (!t?.alive || tid === id) continue;
            const p = previewStrike(s, setup.catalog, {
              attackerId: id,
              actionId,
              target: t.pos,
              desglose: false,
            });
            if (!p.ok) continue;
            probados++;
            cuenta.previsiones++;
            cuenta.acciones.add(actionId);
            if (u.side === "B") cuenta.rivales++;
            const exito = new Map<string, PrevisionGolpe>();
            if (p.objetivo) exito.set(p.objetivo.unitId, p.objetivo);
            for (const o of p.otros) exito.set(o.unitId, o);
            const fallo = new Map((p.fallo?.efectos ?? []).map((o) => [o.unitId, o]));
            const jugable = conTurno(s, id);
            const intent: Intent = arma
              ? { type: "Attack", unitId: id, actionId, target: t.pos }
              : { type: "Cast", unitId: id, spellId: actionId, target: t.pos };
            let suma = 0;
            let n = 0;
            for (let k = 1; k <= 150; k++) {
              const r = decide(
                { ...jugable, rng: createRng(k * 104729 + seed) },
                intent,
                setup.catalog,
              );
              expect(r.ok, `${id} ${actionId}`).toBe(true);
              if (!r.ok) break;
              cuenta.resoluciones++;
              for (const e of r.events) {
                if (e.type === "CounterAttackResolved") {
                  expect(p.contraataque, `${id} ${actionId}: contraataque`).not.toBeNull();
                  expect(e.damage).toBeGreaterThanOrEqual(p.contraataque?.min ?? Infinity);
                  expect(e.damage).toBeLessThanOrEqual(p.contraataque?.max ?? -Infinity);
                  continue;
                }
                const golpe =
                  e.type === "AttackResolved"
                    ? { id: e.defenderId, d: e.damage, f: false }
                    : e.type === "SpellEffectResolved"
                      ? { id: e.targetId, d: Math.abs(e.damageDelta), f: e.failure }
                      : null;
                if (!golpe) continue;
                const previsto = (golpe.f ? fallo : exito).get(golpe.id);
                expect(previsto, `${id} ${actionId} → ${golpe.id}`).toBeDefined();
                if (!previsto) continue;
                expect(golpe.d, `${id} ${actionId} mínimo`).toBeGreaterThanOrEqual(previsto.min);
                expect(golpe.d, `${id} ${actionId} máximo`).toBeLessThanOrEqual(previsto.max);
                cuenta.golpes++;
                if (golpe.id === p.objetivo?.unitId && !golpe.f) {
                  suma += golpe.d;
                  n++;
                }
              }
            }
            if (p.objetivo && n >= 100) {
              const media = suma / n;
              const amplitud = p.objetivo.max - p.objetivo.min;
              expect(
                Math.abs(media - p.objetivo.tipico.esperado),
                `${id} ${actionId}: media ${media} vs ${p.objetivo.tipico.esperado}`,
              ).toBeLessThanOrEqual(Math.max(3, 0.09 * amplitud));
            }
          }
        }
      }
    }
    const resumen = { ...cuenta, acciones: [...cuenta.acciones].sort() };
    evidence("TC-948", "senda-propiedad.json", resumen);
    expect(cuenta.previsiones).toBeGreaterThan(40);
    expect(cuenta.rivales).toBeGreaterThan(15);
    expect(cuenta.golpes).toBeGreaterThan(5000);
    // Armas propias de los rivales de La Senda (las de la «otra fórmula»: impacto base y mínimo distintos).
    expect(resumen.acciones.some((a) => !ctx.catalog.weapons[a] && !ctx.catalog.spells[a])).toBe(
      true,
    );
  });

  it("TC-948 strikeSources: base del catálogo + orígenes = atributo de la batalla, para todas las unidades", () => {
    let comprobados = 0;
    const causas = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const run = conAjustes(
        toBattle(ctx, newRun(ctx, seed, ["guardia", "cazadores", "circulo"][seed % 3])),
        seed,
      );
      const setup = battleSetup(ctx, run);
      const s = partida(setup);
      const fuentes = strikeSources(ctx, run, setup);
      for (const id of s.unitOrder) {
        const u = s.units[id];
        const base = setup.catalog.units[u?.unitId ?? ""]?.baseAttrs;
        if (!u || !base) throw new Error(id);
        const lista = fuentes.attrs?.[id];
        expect(lista, id).toBeDefined();
        for (const a of ATTRS) {
          const suma = (lista ?? []).reduce((t, x) => (x.attr === a ? t + x.delta : t), 0);
          expect(base[a] + suma, `${id} ${a} (semilla ${seed})`).toBe(u.attrs[a]);
          comprobados++;
        }
        for (const x of lista ?? []) {
          causas.add(x.causa);
          expect(x.nombre.length).toBeGreaterThan(0);
        }
      }
    }
    evidence("TC-948", "origenes.json", { comprobados, causas: [...causas].sort() });
    for (const c of ["rango", "cicatriz", "reliquia", "afliccion", "afinidad", "modificador"]) {
      expect([...causas], c).toContain(c);
    }
  });

  it("TC-948 el origen llega al desglose: reliquia, cicatriz y modificador aparecen como sumandos con nombre", () => {
    const run = conAjustes(toBattle(ctx, newRun(ctx, 2, "guardia")), 2);
    const setup = battleSetup(ctx, run);
    const s = apinar(partida(setup));
    const fuentes = strikeSources(ctx, run, setup);
    const vistos = new Set<string>();
    let ejemplo: unknown = null;
    for (const id of s.unitOrder) {
      const u = s.units[id];
      if (!u) continue;
      for (const actionId of setup.catalog.units[u.unitId]?.actions ?? []) {
        for (const tid of s.unitOrder) {
          const t = s.units[tid];
          if (!t || t.side === u.side) continue;
          const sin = previewStrike(s, setup.catalog, { attackerId: id, actionId, targetId: tid });
          const con = previewStrike(s, setup.catalog, {
            attackerId: id,
            actionId,
            targetId: tid,
            fuentes,
          });
          if (!sin.ok || !con.ok || !sin.objetivo || !con.objetivo) continue;
          // Las fuentes solo etiquetan: ninguna cifra cambia.
          expect({ ...con.objetivo, desglose: null }).toEqual({ ...sin.objetivo, desglose: null });
          const d = con.objetivo.desglose;
          if (!d || d.formula !== "golpe") continue;
          for (const parte of ["bruto", "impacto"] as const) {
            const suma = d.sumandos
              .filter((x) => x.parte === parte)
              .reduce((a, x) => a + x.valor, 0);
            expect(suma).toBeCloseTo((parte === "bruto" ? d.bruto : d.impacto) ?? NaN, 9);
          }
          for (const x of d.sumandos) {
            if (x.clave !== "ajuste") continue;
            vistos.add(x.origen?.causa ?? "");
            ejemplo ??= con.objetivo;
          }
        }
      }
    }
    evidence("TC-948", "desglose-senda.json", { causas: [...vistos].sort(), ejemplo });
    expect(vistos.has("rango")).toBe(true);
    expect(
      [...vistos].some((c) =>
        ["reliquia", "cicatriz", "afliccion", "afinidad", "modificador"].includes(c),
      ),
    ).toBe(true);
  });
});

/**
 * Senda en fase de batalla con una reliquia de atributo, una cicatriz, una aflicción de atributo y un modificador de
 * batalla con efecto en atributos, para que haya orígenes de todas las causas.
 */
function conAjustes(run: RunState, seed: number): RunState {
  const c = ctx.config;
  const reliquia = c.reliquias.lista.find((r) =>
    r.efectos.some(
      (e) =>
        e.kind === "atributo" &&
        (e.bando ?? "compania") === "compania" &&
        e.luz === undefined &&
        e.filtro.kind === "todas",
    ),
  );
  const cicatriz = c.caidas.cicatrices[seed % c.caidas.cicatrices.length];
  const afliccion = c.aflicciones.lista.find(
    (a) => a.efecto.kind === "atributo" && a.efecto.luz === undefined,
  );
  const mods = c.modificadores.filter((m) => m.efectos.some((e) => e.kind === "atributo"));
  const mod = mods[seed % mods.length];
  const p = run.pendiente;
  if (!reliquia || !cicatriz || !afliccion || !mod || p?.fase !== "batalla") {
    throw new Error("datos de senda.json insuficientes para el caso");
  }
  const attr = cicatriz.attr ?? "FUE";
  return {
    ...run,
    reliquias: run.reliquias.includes(reliquia.id)
      ? run.reliquias
      : [...run.reliquias, reliquia.id],
    compania: run.compania.map((u, i) =>
      i !== 0
        ? u
        : {
            ...u,
            attrs: { ...u.attrs, [attr]: u.attrs[attr] + cicatriz.delta },
            cicatrices: [...u.cicatrices, { id: cicatriz.id, attr }],
            aflicciones: [...u.aflicciones, { id: afliccion.id, restantes: 3 }],
          },
    ),
    pendiente: {
      ...p,
      modificador: mod.id,
      luz: (["dia", "crepusculo", "noche"] as const)[seed % 3] ?? "dia",
    },
  };
}

function conLuz(run: RunState, luz: "dia" | "crepusculo" | "noche"): RunState {
  const p = run.pendiente;
  if (p?.fase !== "batalla") throw new Error("la senda no está en batalla");
  return { ...run, pendiente: { ...p, luz } };
}
