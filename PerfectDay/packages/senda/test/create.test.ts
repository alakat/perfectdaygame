/** TC-440 (HU-041, feliz) y TC-441 (HU-041, error): crear una senda. */
import { stableHash } from "@perfectday/content";
import { unitCost } from "@perfectday/protocol";
import { createRng, rollRankAttrs } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import { clockParts, createRun, subSeed, unitMaxPv } from "../src";
import { companyCatalog, companyVit } from "../src/catalog";
import { newRun, withConfig, lineal } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());

describe("TC-440 crear una senda", () => {
  it("TC-440 misma entrada, mismo estado (stableHash) y semillas distintas dan sendas distintas", () => {
    const a = newRun(ctx, 42, "guardia");
    const b = newRun(ctx, 42, "guardia");
    expect(stableHash(a)).toBe(stableHash(b));
    expect(stableHash(newRun(ctx, 43, "guardia"))).not.toBe(stableHash(a));
  });

  it("TC-440 la senda lineal de un acto: batallas, los campamentos de las reglas 2 y 6 y el jefe, con una marcha por parada", () => {
    const run = newRun(ctx, 7, "cazadores");
    const ids = Object.keys(run.paradas).sort();
    const etapas = ctx.config.actos[0]?.etapas ?? 0;
    expect(ids).toEqual(Array.from({ length: etapas + 1 }, (_, e) => `a1e${e + 1}p0`));
    const marchas: number[] = [];
    for (const id of ids) {
      const p = run.paradas[id];
      // Reglas 2 y 6 del generador: la última etapa lleva un campamento aunque el sorteo solo dé batallas, y sin
      // pesos de mercado ni de campamento la etapa 2 también (todo camino pasa por uno antes de la cuarta etapa).
      expect(p?.tipo).toBe(
        p?.etapa === etapas + 1
          ? "jefe"
          : p?.etapa === etapas || p?.etapa === 2
            ? "campamento"
            : "batalla",
      );
      if (p?.entrada !== null && p?.entrada !== undefined) marchas.push(p.entrada);
      for (const c of p?.siguientes ?? []) marchas.push(c.tramos);
    }
    expect(marchas).toHaveLength(etapas + 1);
    for (const m of marchas) expect(ctx.config.reloj.marchas).toContain(m);
    evidence("TC-440", "paradas.json", run.paradas);
  });

  it("TC-440 compañía: keys, nombres distintos, atributos de rollRankAttrs y PV al máximo", () => {
    for (const company of ctx.config.companias.filter((c) => c.desbloqueo === undefined)) {
      const run = newRun(ctx, 99, company.id);
      expect(run.compania.map((u) => u.key)).toEqual(company.units.map((_, i) => `u${i + 1}`));
      expect(new Set(run.compania.map((u) => u.nombre)).size).toBe(run.compania.length);
      run.compania.forEach((u, i) => {
        const ref = company.units[i];
        expect(u.unitId).toBe(ref?.unitId);
        // DEC-083: la VIT de partida sale del catálogo de la compañía (compania.supervivencia, número de S).
        const cat = companyCatalog(ctx, run.ascension);
        const base = ctx.catalog.units[u.unitId]?.baseAttrs.VIT ?? 0;
        expect(cat.units[u.unitId]?.baseAttrs.VIT).toBe(
          companyVit(ctx.config.compania.supervivencia, base),
        );
        const esperado = rollRankAttrs(
          cat,
          u.unitId,
          u.rank,
          createRng(subSeed(run.seed, "atributos", u.key)),
        ).attrs;
        expect(u.attrs).toEqual(esperado);
        expect(u.pv).toBe(unitMaxPv(ctx, run, u.key));
        expect(ctx.config.nombres).toContain(u.nombre);
      });
    }
  });

  it("TC-440 provisiones = provisionesBase − coste; reloj en el tramo 0 (alba del día 1); configHash", () => {
    const resumen: Record<string, unknown> = {};
    for (const company of ctx.config.companias.filter((c) => c.desbloqueo === undefined)) {
      const run = newRun(ctx, 5, company.id);
      const coste = company.units.reduce(
        (s, u) => s + (unitCost(ctx.catalog, u.unitId, u.rank) ?? 0),
        0,
      );
      expect(run.provisiones).toBe(Math.max(0, ctx.config.compania.provisionesBase - coste));
      expect(run.reloj).toBe(0);
      expect(run.ultimaAcampada).toBe(0);
      expect(run.configHash).toBe(stableHash(ctx.config));
      expect(run.fase).toBe("mapa");
      resumen[company.id] = {
        provisiones: run.provisiones,
        coste,
        reloj: clockParts(ctx.config, run.reloj),
      };
    }
    // Con 10 tramos por franja fijados en el test: el tramo 0 es el primero del alba del día 1.
    const c10 = withConfig(ctx, (c) => (c.reloj.tramosPorFranja = 10));
    expect(clockParts(c10.config, 0)).toEqual({
      dia: 1,
      franja: "alba",
      tramo: 1,
      tramosFranja: 10,
    });
    evidence("TC-440", "companias.json", resumen);
  });

  it("TC-440 si llegan dia y seed, manda dia", () => {
    const a = createRun(ctx, { seed: 1, companyId: "guardia", dia: "2026-11-19" });
    const b = createRun(ctx, { seed: 2, companyId: "guardia", dia: "2026-11-19" });
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) {
      expect(a.run.seed).toBe(20261119);
      expect(stableHash(a.run)).toBe(stableHash(b.run));
    }
  });
});

describe("TC-441 [alternativo] entradas no válidas de createRun", () => {
  const codes: Record<string, string> = {};
  const code = (name: string, r: ReturnType<typeof createRun>) => {
    codes[name] = r.ok ? "ok" : r.code;
    return r.ok ? "ok" : r.code;
  };

  it("TC-441 [alternativo] SEMILLA_INVALIDA: negativa, decimal y mayor que 4 294 967 295", () => {
    expect(code("negativa", createRun(ctx, { seed: -1, companyId: "guardia" }))).toBe(
      "SEMILLA_INVALIDA",
    );
    expect(code("decimal", createRun(ctx, { seed: 1.5, companyId: "guardia" }))).toBe(
      "SEMILLA_INVALIDA",
    );
    expect(code("enorme", createRun(ctx, { seed: 4_294_967_296, companyId: "guardia" }))).toBe(
      "SEMILLA_INVALIDA",
    );
    expect(code("maxima", createRun(ctx, { seed: 4_294_967_295, companyId: "guardia" }))).toBe(
      "ok",
    );
  });

  it("TC-441 [alternativo] COMPANIA_DESCONOCIDA y DIA_INVALIDO", () => {
    expect(code("compania", createRun(ctx, { seed: 1, companyId: "nadie" }))).toBe(
      "COMPANIA_DESCONOCIDA",
    );
    expect(
      code("diaForma", createRun(ctx, { seed: 1, companyId: "guardia", dia: "19-11-2026" })),
    ).toBe("DIA_INVALIDO");
    expect(
      code("diaIrreal", createRun(ctx, { seed: 1, companyId: "guardia", dia: "2026-02-30" })),
    ).toBe("DIA_INVALIDO");
  });

  it("TC-441 [alternativo] CONFIG_INVALIDA con una unidad de luz.porUnidad que no está en el catálogo", () => {
    const bad = withConfig(ctx, (c) => {
      c.luz.porUnidad["unit.fantasma"] = { afinidad: "diurna", attr: "ATQ" };
    });
    const r = createRun(bad, { seed: 1, companyId: "guardia" });
    expect(code("config", r)).toBe("CONFIG_INVALIDA");
    if (!r.ok) expect(r.message).toContain("unit.fantasma");
    evidence("TC-441", "create-run-errores.json", codes);
  });
});
