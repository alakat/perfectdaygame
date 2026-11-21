/**
 * Luz v2 (ESP-010 §2.5; DEC-071): TC-695 (afinidades por luz, también de los arquetipos de rival; ninguna regla toca
 * VIT) y TC-696 (botín nocturno).
 */
import { describe, expect, it } from "vitest";
import { ATTRS, type Luz } from "@perfectday/content";
import { affinityAdjust, rivalAttrs, unitAffinity } from "../src/attrs";
import { rivalCatalog } from "../src/catalog";
import type { RunState } from "../src/types";
import { enFase, fakeOutcome, newRun, resolve, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = sendaCtx();
const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];

describe("TC-695 afinidades de luz v2", () => {
  it("TC-695 el ajuste de cada unidad (catálogo base y arquetipos) con cada luz es el de luz.reglas de su afinidad", () => {
    const cat = rivalCatalog(base);
    const tabla: Record<string, unknown> = {};
    for (const id of Object.keys(cat.units)) {
      const def = unitAffinity(base, id);
      for (const luz of LUCES) {
        const esperado = base.config.luz.reglas[def.afinidad]
          .filter((r) => r.luz === luz)
          .flatMap((r) => {
            const attr = r.attr === "propio" ? def.attr : r.attr;
            return attr === null ? [] : [{ attr, delta: r.delta, causa: "afinidad", origen: null }];
          });
        expect(affinityAdjust(base, id, luz), `${id} ${luz}`).toEqual(esperado);
        tabla[`${id}|${luz}`] = esperado.map((a) => `${a.attr}${a.delta > 0 ? "+" : ""}${a.delta}`);
      }
    }
    evidence("TC-695", "ajustes.json", tabla);
  });

  it("TC-695 diurna y nocturna ganan en su luz y pierden en la contraria; la crepuscular gana en el crepúsculo y pierde fuera; ninguna regla toca VIT", () => {
    const r = base.config.luz.reglas;
    const suma = (af: keyof typeof r, luz: Luz) =>
      r[af].filter((x) => x.luz === luz).reduce((s, x) => s + x.delta, 0);
    expect(suma("diurna", "dia")).toBeGreaterThan(0);
    expect(suma("diurna", "noche")).toBeLessThan(0);
    expect(suma("diurna", "crepusculo")).toBe(0);
    expect(suma("nocturna", "noche")).toBeGreaterThan(0);
    expect(suma("nocturna", "dia")).toBeLessThan(0);
    expect(suma("nocturna", "crepusculo")).toBe(0);
    expect(suma("crepuscular", "crepusculo")).toBeGreaterThan(0);
    expect(suma("crepuscular", "dia")).toBeLessThan(0);
    expect(suma("crepuscular", "noche")).toBeLessThan(0);
    expect(r.neutra).toEqual([]);
    for (const lista of Object.values(r)) for (const x of lista) expect(x.attr).not.toBe("VIT");
    const defs = [
      ...Object.values(base.config.luz.porUnidad),
      ...Object.values(base.config.luz.porClase),
    ];
    for (const d of defs) expect(d.attr).not.toBe("VIT");
    for (const id of Object.keys(rivalCatalog(base).units))
      for (const luz of LUCES)
        expect(affinityAdjust(base, id, luz).every((a) => a.attr !== "VIT")).toBe(true);
  });

  it("TC-695 en la batalla los arquetipos reciben su ajuste de luz (tirador diurno de día y de noche)", () => {
    const run = newRun(base, 1);
    const cat = rivalCatalog(base);
    const id = "unit.rival_tirador";
    const attrs = cat.units[id]?.baseAttrs;
    if (!attrs) throw new Error(id);
    for (const luz of LUCES) {
      const a = rivalAttrs(base, run, id, attrs, luz, null).attrs;
      for (const k of ATTRS) {
        const delta = affinityAdjust(base, id, luz)
          .filter((x) => x.attr === k)
          .reduce((s, x) => s + x.delta, 0);
        expect(a[k]).toBe(Math.max(1, attrs[k] + delta));
      }
    }
  });
});

describe("TC-696 botín nocturno", () => {
  it("TC-696 una batalla ganada de noche da ceil(base × (1 + botinNoche)) provisiones; de día, la base", () => {
    const ctx = withConfig(base, (c) => (c.luz.botinNoche = 0.25));
    const run = enFase(ctx, "batalla", { seed: 3 });
    const con = (luz: Luz): RunState => {
      const r = clone(run);
      r.pendiente.luz = luz;
      // Una sola batalla de un asalto: se compara la ganancia de la misma parada.
      r.pendiente.asaltos = r.pendiente.asalto;
      return r as RunState;
    };
    const ganancia = (r0: RunState) => {
      const r = resolve(ctx, r0, fakeOutcome(ctx, r0, { winner: "A", time: 50 }));
      return r.cronica
        .slice(r0.cronica.length)
        .filter((e) => e.tipo === "provisionesCambiadas" && e.causa === "batalla")
        .reduce((s, e) => s + (e.tipo === "provisionesCambiadas" ? e.cantidad : 0), 0);
    };
    const dia = ganancia(con("dia"));
    const noche = ganancia(con("noche"));
    expect(dia).toBeGreaterThan(0);
    expect(noche).toBe(Math.ceil(dia * 1.25 - 1e-9));
    expect(ganancia(con("crepusculo"))).toBe(dia);
    // Con botinNoche 0, igual de noche que de día.
    const sin = withConfig(ctx, (c) => (c.luz.botinNoche = 0));
    const r0 = con("noche");
    const r = resolve(sin, r0, fakeOutcome(sin, r0, { winner: "A", time: 50 }));
    const g = r.cronica
      .slice(r0.cronica.length)
      .filter((e) => e.tipo === "provisionesCambiadas" && e.causa === "batalla")
      .reduce((s, e) => s + (e.tipo === "provisionesCambiadas" ? e.cantidad : 0), 0);
    expect(g).toBe(dia);
    evidence("TC-696", "botin-nocturno.json", { dia, noche, sinBotinNoche: g });
  });
});
