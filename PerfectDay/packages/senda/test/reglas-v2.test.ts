/**
 * La Senda con el conjunto de reglas v2 (DEC-096, DEC-097; ESP-013): TC-985 fórmula única con los datos reales,
 * TC-987 y TC-988 refuerzo diario, TC-990 rollback, TC-991 guardados y TC-997 refuerzo del día para el parte.
 */
import { rulesetById, stableHash, withRuleset, type Catalog } from "@perfectday/content";
import { initMatch, previewStrike } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import {
  battleSetup,
  companyCatalog,
  dailyFactor,
  dailyReinforcement,
  parseRun,
  rivalCatalog,
  rivalLifeFactor,
  runRulesTag,
  serializeRun,
  unitMaxPv,
  type RunState,
  type SendaCtx,
} from "../src";
import { companyVit } from "../src/catalog";
import { dayLength } from "../src/clock";
import { enFase, newRun } from "./helpers";
import { evidence, rawSenda, sendaCtx, sendaCtxFor } from "./support";

const v1 = sendaCtx();
const v2 = sendaCtxFor("v2");

/** Senda en batalla con el reloj de la batalla llevado al día `dia` (misma franja y tramo). */
function batallaEnDia(ctx: SendaCtx, dia: number, seed = 3): RunState {
  const run = enFase(ctx, "batalla", { seed });
  const p = run.pendiente;
  if (p?.fase !== "batalla") throw new Error("sin batalla");
  const D = dayLength(ctx.config);
  const reloj = (p.reloj % D) + (dia - 1) * D;
  return { ...run, reloj, pendiente: { ...p, reloj } };
}

describe("TC-985 una sola fórmula para la compañía y los rivales", () => {
  it("TC-985 con v2, todas las armas y hechizos del catálogo de La Senda comparten impacto base, mínimo y daño mínimo", () => {
    const cat = rivalCatalog(v2);
    const reglas = cat.rules.reglas;
    if (!reglas) throw new Error("el catálogo v2 no lleva conjunto de reglas");
    const fns = [
      ...Object.values(cat.weapons).map((w) => ({ id: w.id, hit: w.hit, damage: w.damage })),
      ...Object.values(cat.spells).flatMap((s) =>
        s.effect.kind === "damage"
          ? [{ id: s.id, hit: s.effect.hit, damage: s.effect.damage }]
          : [],
      ),
    ];
    expect(fns.length).toBeGreaterThan(30);
    for (const f of fns) {
      expect(f.hit.base, f.id).toBe(reglas.formula.impactoBase);
      expect(f.hit.min, f.id).toBe(reglas.formula.impactoMin);
      expect(f.hit.luck, f.id).toBe(0);
      expect(f.damage.min, f.id).toBe(reglas.formula.danoMin);
      expect(f.damage.weakMult, f.id).toBe(1);
      expect(f.damage.critAt, f.id).toBe(1);
    }
    // Con v1 los rivales tienen su fórmula propia (impacto base 0,4 y daño mínimo 0,5).
    const viejo = rivalCatalog(v1);
    expect(viejo.weapons["weapon.rival_garrote"]?.hit.base).toBe(0.4);
    expect(viejo.weapons["weapon.rival_garrote"]?.damage.min).toBe(0.5);
    expect(viejo.weapons["weapon.blade"]?.hit.base).toBe(1);
  });

  it("TC-985 un rival y una unidad propia con los mismos atributos y la misma arma hacen el mismo daño", () => {
    const cat = rivalCatalog(v2);
    const mapa = v2.maps[0];
    if (!mapa) throw new Error("sin mapas");
    const filas: Record<string, unknown>[] = [];
    for (const [propia, rival, arma] of [
      ["unit.soldier", "unit.rival_verdugo", "weapon.rival_espadon"],
      ["unit.lancer", "unit.rival_morralla", "weapon.rival_garrote"],
      ["unit.goliath", "unit.rival_bruto", "weapon.blade"],
    ] as const) {
      // Las dos unidades llevan el arma (se añade a sus acciones) y los mismos atributos.
      const conArma: Catalog = {
        ...cat,
        units: Object.fromEntries(
          Object.entries(cat.units).map(([id, u]) => [
            id,
            id === propia || id === rival ? { ...u, actions: [arma] } : u,
          ]),
        ),
      };
      const attrs = { ATQ: 2, DEF: 2, FUE: 2, RES: 1, INI: 1, VIT: 3, AM: 1, MOV: 3 };
      const { state } = initMatch(
        conArma,
        mapa,
        [
          { side: "A", units: [{ unitId: propia, rank: 1, pos: [4, 5], attrs }] },
          { side: "B", units: [{ unitId: rival, rank: 1, pos: [4, 4], attrs }] },
        ],
        1,
      );
      const ida = previewStrike(state, conArma, {
        attackerId: "A1",
        actionId: arma,
        targetId: "B1",
      });
      const vuelta = previewStrike(state, conArma, {
        attackerId: "B1",
        actionId: arma,
        targetId: "A1",
      });
      if (!ida.ok || !vuelta.ok || !ida.objetivo || !vuelta.objetivo)
        throw new Error("sin previsión");
      expect(ida.objetivo.min, arma).toBe(ida.objetivo.max);
      expect(vuelta.objetivo.min, arma).toBe(ida.objetivo.min);
      expect(vuelta.objetivo.max, arma).toBe(ida.objetivo.max);
      filas.push({ propia, rival, arma, dano: ida.objetivo.min, pv: ida.objetivo.maxPv });
    }
    evidence("TC-985", "formula-unica.json", filas);
  });

  it("TC-985 con v2 la compañía no tiene VIT mínima propia: sus PV son VIT × escala de PV", () => {
    const escala = v2.catalog.rules.reglas?.escala.pv ?? 0;
    // Ola 7 (DEC-125): sin VIT mínima (vitMin 1), pero con el factor de supervivencia de la senda larga.
    const sup = v2.config.compania.supervivencia;
    expect(sup.vitMin).toBe(1);
    // Sin la muleta de la VIT mínima, la VIT de partida es la del catálogo más los ajustes de unidad declarados y
    // visibles de La Senda (DEC-085), que valen igual para esa unidad en la compañía y como rival, por el factor de
    // supervivencia de la compañía (DEC-083), que no toca a los rivales.
    const ajuste = v2.config.ajustesUnidad?.["unit.archer"]?.VIT ?? 0;
    expect(companyCatalog(v2, 0).units["unit.archer"]?.baseAttrs.VIT).toBe(
      companyVit(sup, 1 + ajuste),
    );
    expect(rivalCatalog(v2).units["unit.archer"]?.baseAttrs.VIT).toBe(1 + ajuste);
    // Con v1, la muleta sigue: VIT mínima 2.
    expect(v1.config.compania.supervivencia.vitMin).toBe(2);
    expect(companyCatalog(v1, 0).units["unit.archer"]?.baseAttrs.VIT).toBe(
      companyVit(v1.config.compania.supervivencia, 1),
    );
    for (const companyId of ["guardia", "cazadores", "circulo"]) {
      const run = newRun(v2, 5, companyId);
      for (const u of run.compania) {
        expect(u.pv, `${companyId} ${u.unitId}`).toBe(Math.round(u.attrs.VIT * escala));
        expect(unitMaxPv(v2, run, u.key)).toBe(u.pv);
        expect(u.pv).toBeLessThan(1000);
      }
    }
  });
});

/** Refuerzo de vida por día de senda.json (DEC-097, reescalado en la ola 7). */
const P = v2.config.rivales.refuerzoDiario?.porDia ?? 0;

describe("TC-987 refuerzo diario de los rivales: días 1, 2 y 3", () => {
  // Ola 7 (DEC-125): el refuerzo por día se reescala a la senda larga; el caso lee `porDia` de senda.json.
  it("TC-987 el factor es 1, 1 + porDia y 1 + 2 × porDia con los números de senda.json", () => {
    const def = v2.config.rivales.refuerzoDiario;
    expect(def).toEqual({
      porDia: P,
      forma: "lineal",
      aplicaA: ["vida"],
      en: ["batalla", "elite", "jefe"],
      max: 2,
    });
    expect(P).toBeGreaterThan(0);
    [1, 2, 3, 4].forEach((d) => expect(dailyFactor(def, d)).toBeCloseTo(1 + P * (d - 1), 10));
    for (const tipo of ["batalla", "elite", "jefe"] as const) {
      expect(rivalLifeFactor(v2.config, 1, tipo)).toBe(1);
      expect(rivalLifeFactor(v2.config, 2, tipo)).toBeCloseTo(1 + P, 10);
      expect(rivalLifeFactor(v2.config, 3, tipo)).toBeCloseTo(1 + 2 * P, 10);
    }
  });

  it("TC-987 la batalla del día 2 tiene rivales con porDia más de PV máximos y la del día 3, el doble; la compañía no cambia", () => {
    const escala = v2.catalog.rules.reglas?.escala.pv ?? 0;
    const porDia: Record<string, unknown> = {};
    let base: readonly number[] = [];
    for (const dia of [1, 2, 3]) {
      const run = batallaEnDia(v2, dia);
      const setup = battleSetup(v2, run);
      const { state } = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
      const rivales = Object.values(state.units).filter((u) => u.side === "B");
      const propias = Object.values(state.units).filter((u) => u.side === "A");
      expect(rivales.length).toBeGreaterThan(0);
      const sinRefuerzo = rivales.map((u) => Math.round(u.attrs.VIT * escala));
      if (dia === 1) base = sinRefuerzo;
      // Mismos rivales los tres días (misma parada y semilla): solo cambian sus PV máximos.
      expect(sinRefuerzo).toEqual(base);
      const factor = 1 + P * (dia - 1);
      rivales.forEach((u, i) => {
        expect(u.maxPv, `día ${dia} ${u.id}`).toBe(Math.round((sinRefuerzo[i] ?? 0) * factor));
        // Entran con todos sus PV reforzados.
        expect(setup.pvIniciales[u.id]).toBe(u.maxPv);
      });
      for (const u of propias) expect(u.maxPv).toBe(Math.round(u.attrs.VIT * escala));
      porDia[`dia${dia}`] = rivales.map((u) => ({
        unidad: u.unitId,
        vit: u.attrs.VIT,
        pvMax: u.maxPv,
      }));
    }
    evidence("TC-987", "pv-rivales-por-dia.json", porDia);
  });
});

describe("TC-988 refuerzo diario apagado o con otros parámetros", () => {
  it("TC-988 con la pieza P-03 apagada la configuración no trae la regla y los PV rivales no cambian con el día", () => {
    const sin = sendaCtxFor("v2", (r) => ({ ...r, piezas: { ...r.piezas, p03: false } }));
    expect(sin.config.rivales.refuerzoDiario).toBeUndefined();
    const escala = sin.catalog.rules.reglas?.escala.pv ?? 0;
    for (const dia of [1, 3]) {
      const setup = battleSetup(sin, batallaEnDia(sin, dia));
      const { state } = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
      for (const u of Object.values(state.units))
        expect(u.maxPv, `día ${dia}`).toBe(Math.round(u.attrs.VIT * escala));
      expect(setup.armies[1]?.units.every((u) => u.maxPv === undefined)).toBe(true);
    }
    expect(dailyReinforcement(sin, newRun(sin, 1), 3).vida).toBe(0);
  });

  it("TC-988 con v1 (reglas originales) no hay refuerzo aunque senda.json traiga sus parámetros", () => {
    expect((rawSenda()["rivales"] as Record<string, unknown>)["refuerzoDiario"]).toBeDefined();
    expect(v1.config.rivales.refuerzoDiario).toBeUndefined();
    const setup = battleSetup(v1, batallaEnDia(v1, 3));
    const { state } = initMatch(setup.catalog, setup.map, setup.armies, setup.seed);
    for (const u of Object.values(state.units).filter((x) => x.side === "B"))
      expect(u.maxPv).toBe(Math.round(u.attrs.VIT * 100));
  });

  it("TC-988 [alternativo] porDia 0, forma compuesta, tope, tipo de parada y destino son parámetros", () => {
    const base = v2.config.rivales.refuerzoDiario;
    if (!base) throw new Error("sin refuerzo en v2");
    expect(dailyFactor({ ...base, porDia: 0 }, 5)).toBe(1);
    expect(dailyFactor(undefined, 5)).toBe(1);
    expect(dailyFactor({ ...base, forma: "compuesta" }, 3)).toBeCloseTo((1 + P) ** 2, 10);
    expect(dailyFactor({ ...base, porDia: 0.5, max: 1.6 }, 4)).toBe(1.6);
    const soloJefes = {
      ...v2.config,
      rivales: { ...v2.config.rivales, refuerzoDiario: { ...base, en: ["jefe" as const] } },
    };
    expect(rivalLifeFactor(soloJefes, 3, "batalla")).toBe(1);
    expect(rivalLifeFactor(soloJefes, 3, "jefe")).toBeCloseTo(1 + 2 * P, 10);
    const sinVida = {
      ...v2.config,
      rivales: { ...v2.config.rivales, refuerzoDiario: { ...base, aplicaA: [] } },
    };
    expect(rivalLifeFactor(sinVida, 3, "batalla")).toBe(1);
  });
});

describe("TC-990 rollback: con v1 La Senda es exactamente la de antes", () => {
  it("TC-990 la configuración de v1 no lleva nada nuevo y su huella no cambia", () => {
    const crudo = rawSenda();
    const sinBloque = { ...crudo };
    delete sinBloque["reglas"];
    const rivales = { ...(sinBloque["rivales"] as Record<string, unknown>) };
    delete rivales["refuerzoDiario"];
    const antes = sendaCtxFor("v1", (r) => r, { ...sinBloque, rivales });
    expect(v1.config).toEqual(antes.config);
    expect(stableHash(v1.config)).toBe(stableHash(antes.config));
    expect("reglas" in v1.config).toBe(false);
    // El catálogo de v1 es el original: sin conjunto de reglas y con la escala única.
    expect(v1.catalog.rules.reglas).toBeUndefined();
    expect(v1.catalog.rules.damageScale).toBe(100);
    expect(withRuleset(v1.catalog, rulesetById("v1"))).toBe(v1.catalog);
    expect(runRulesTag(v1)).toBe("v1");
    const run = newRun(v1, 5);
    expect("reglas" in run).toBe(false);
    for (const u of run.compania) expect(u.pv).toBe(u.attrs.VIT * 100);
    evidence("TC-990", "huella-config-v1.json", {
      configHash: stableHash(v1.config),
      configHashV2: stableHash(v2.config),
      reglasV1: runRulesTag(v1),
      reglasV2: runRulesTag(v2),
    });
  });

  it("TC-990 v1 y v2 difieren en huella, etiqueta y cifras, y los ajustes de D-3 solo se aplican con D-3", () => {
    expect(stableHash(v2.config)).not.toBe(stableHash(v1.config));
    expect(runRulesTag(v2)).toMatch(/^v2:[0-9a-f]{12}$/);
    const sinD3 = sendaCtxFor("v2", (r) => ({ ...r, piezas: { ...r.piezas, d3: false } }));
    expect(sinD3.config.compania.supervivencia).toEqual(v1.config.compania.supervivencia);
    expect(sinD3.config.rivales.catalogo).toEqual(v1.config.rivales.catalogo);
    expect(sinD3.catalog.rules.damageScale).toBe(100);
  });
});

describe("TC-991 guardados entre conjuntos de reglas", () => {
  it("TC-991 una senda guardada con v1 se carga con v1, idéntica", () => {
    for (const fase of ["mapa", "batalla", "botin"] as const) {
      const run = enFase(v1, fase, { seed: 11 });
      const texto = serializeRun(run);
      expect(texto.includes('"reglas"')).toBe(false);
      const r = parseRun(v1, texto);
      if (!r.ok) throw new Error(r.code);
      expect(r.run).toEqual(run);
    }
  });

  it("TC-991 [error] una senda guardada con v1 no se carga con v2: REGLAS_DISTINTAS, sin tocar el texto", () => {
    const run = enFase(v1, "batalla", { seed: 11 });
    const texto = serializeRun(run);
    const r = parseRun(v2, texto);
    expect(r).toEqual({ ok: false, code: "REGLAS_DISTINTAS" });
    // No se convierte: el texto guardado sigue cargando con v1.
    expect(parseRun(v1, texto).ok).toBe(true);
    evidence("TC-991", "guardado-v1-con-v2.json", { cargaConV1: true, cargaConV2: r });
  });

  it("TC-991 [error] una senda guardada con v2 no se carga con v1 ni con un v2 de otros parámetros", () => {
    const run = enFase(v2, "batalla", { seed: 11 });
    expect(run.reglas).toBe(runRulesTag(v2));
    const texto = serializeRun(run);
    const ok = parseRun(v2, texto);
    if (!ok.ok) throw new Error(ok.code);
    expect(ok.run).toEqual(run);
    expect(parseRun(v1, texto)).toEqual({ ok: false, code: "REGLAS_DISTINTAS" });
    const otro = sendaCtxFor("v2", (r) => ({
      ...r,
      critico: { ...r.critico, mult: r.critico.mult + 0.5 },
    }));
    expect(parseRun(otro, texto)).toEqual({ ok: false, code: "REGLAS_DISTINTAS" });
  });

  it("TC-991 [error] formato y versión siguen dando su código antes que las reglas", () => {
    expect(parseRun(v2, "{")).toEqual({ ok: false, code: "FORMATO" });
    expect(parseRun(v2, JSON.stringify({ version: 1 }))).toEqual({ ok: false, code: "VERSION" });
    const run = JSON.parse(serializeRun(newRun(v2, 2))) as Record<string, unknown>;
    expect(parseRun(v2, JSON.stringify({ ...run, configHash: "sha256:otra" }))).toEqual({
      ok: false,
      code: "CONFIG_DISTINTA",
    });
  });
});

describe("TC-997 refuerzo del día para el parte", () => {
  it("TC-997 el núcleo da el refuerzo real de cada día: presupuesto (DEC-072) y vida (DEC-097)", () => {
    const run = newRun(v2, 1);
    expect(dailyReinforcement(v2, run, 1)).toEqual({ dia: 1, presupuesto: 0, vida: 0 });
    const d2 = dailyReinforcement(v2, run, 2);
    const E = v2.config.rivales.escaladoPorDia;
    expect(d2.presupuesto).toBeCloseTo(E, 10);
    expect(d2.vida).toBeCloseTo(P, 10);
    const d3 = dailyReinforcement(v2, run, 3);
    expect(d3.presupuesto).toBeCloseTo(2 * E, 10);
    expect(d3.vida).toBeCloseTo(2 * P, 10);
    // Con v1 solo existe el del presupuesto.
    const d2v1 = dailyReinforcement(v1, newRun(v1, 1), 2);
    expect(d2v1.presupuesto).toBeCloseTo(v1.config.rivales.escaladoPorDia, 10);
    expect(d2v1.vida).toBe(0);
  });
});
