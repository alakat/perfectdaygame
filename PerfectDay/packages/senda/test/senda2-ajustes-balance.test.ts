/**
 * Ajustes de balance de unidades solo en La Senda (DEC-085; comentario de Miki «los asesinos están muy
 * desbalanceados»): TC-841 (el ajuste de `ajustesUnidad` llega al catálogo de la compañía y al de rivales, y no toca
 * catalog.json ni los demás modos) y TC-846 [alternativo] (ajustes no válidos y suelo en 0). Ningún test fija el valor
 * del ajuste: se lee de la configuración (ESP-012 §8.1).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ATTRS, loadCatalog, parseSendaConfig, type Attr } from "@perfectday/content";
import { companyCatalog, rivalCatalog, withUnitAdjustments } from "../src/catalog";
import { createRun } from "../src/run";
import { withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../content/data");
const real = sendaCtx();
const sinAjustes = withConfig(real, (c) => {
  delete c.ajustesUnidad;
});

describe("TC-841 ajustes de balance de unidades en La Senda", () => {
  it("TC-841 cada ajuste de ajustesUnidad se suma al atributo base en los catálogos de la senda y en ningún otro", () => {
    const ajustes = real.config.ajustesUnidad ?? {};
    // El asesino es la unidad ajustada (y solo se ajusta a la baja).
    expect(Object.keys(ajustes)).toContain("unit.assassin");
    const filas: unknown[] = [];
    const rcat = rivalCatalog(real);
    const ccat = companyCatalog(real, 0);
    const ccatNeutro = companyCatalog(sinAjustes, 0);
    for (const [id, delta] of Object.entries(ajustes)) {
      const base = real.catalog.units[id];
      if (!base) throw new Error(`unidad inexistente ${id}`);
      for (const a of ATTRS) {
        const d = (delta as Partial<Record<Attr, number>>)[a] ?? 0;
        const esperado = Math.max(0, base.baseAttrs[a] + d);
        expect(rcat.units[id]?.baseAttrs[a], `${id} ${a} rivales`).toBe(esperado);
        // En la compañía, sobre la VIT de la supervivencia (DEC-083) se suma el ajuste.
        if (a !== "VIT") expect(ccat.units[id]?.baseAttrs[a], `${id} ${a} compañía`).toBe(esperado);
      }
      filas.push({ id, delta, antes: base.baseAttrs, despues: rcat.units[id]?.baseAttrs });
    }
    // Las demás unidades no cambian; el catálogo global (el de los demás modos) tampoco.
    for (const id of Object.keys(real.catalog.units).filter((x) => !(x in ajustes))) {
      expect(rcat.units[id]?.baseAttrs).toEqual(real.catalog.units[id]?.baseAttrs);
      expect(ccat.units[id]?.baseAttrs).toEqual(ccatNeutro.units[id]?.baseAttrs);
    }
    // El catálogo global se lee tal cual de catalog.json (sin ajustes).
    const crudo = JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")) as {
      units: Record<string, { baseAttrs: Record<string, number> }>;
    };
    const global = loadCatalog(crudo);
    if (!global.ok) throw new Error("catalog.json no válido");
    expect(real.catalog.units["unit.assassin"]?.baseAttrs).toEqual(
      global.catalog.units["unit.assassin"]?.baseAttrs,
    );
    // Una compañía nueva con asesino sale con el atributo ajustado.
    const circulo = real.config.companias.find((c) =>
      c.units.some((u) => u.unitId === "unit.assassin"),
    );
    if (!circulo) throw new Error("ninguna compañía con asesino");
    const r = createRun(real, {
      seed: 1,
      companyId: circulo.id,
      desbloqueos: real.config.desbloqueos.map((d) => d.id),
    });
    if (!r.ok) throw new Error(r.code);
    const asesino = r.run.compania.find((u) => u.unitId === "unit.assassin");
    const n = createRun(sinAjustes, {
      seed: 1,
      companyId: circulo.id,
      desbloqueos: real.config.desbloqueos.map((d) => d.id),
    });
    if (!n.ok) throw new Error(n.code);
    const neutro = n.run.compania.find((u) => u.unitId === "unit.assassin");
    const dFue = (ajustes["unit.assassin"] as Partial<Record<Attr, number>>).FUE ?? 0;
    expect((asesino?.attrs.FUE ?? 0) - (neutro?.attrs.FUE ?? 0)).toBe(
      Math.max(0, (neutro?.attrs.FUE ?? 0) + dFue) - (neutro?.attrs.FUE ?? 0),
    );
    evidence("TC-841", "ajustes.json", {
      filas,
      compania: { con: asesino?.attrs, sin: neutro?.attrs },
    });
  });
});

describe("TC-846 [alternativo] ajustes de balance no válidos", () => {
  it("TC-846 [alternativo] se rechazan atributos o valores fuera de rango y unidades inexistentes; el atributo no baja de 0", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- los tests mutan copias libremente
    const casos: [string, (c: Record<string, any>) => void][] = [
      ["atributo inexistente", (c) => (c.ajustesUnidad = { "unit.assassin": { XYZ: -1 } })],
      ["valor fuera de rango", (c) => (c.ajustesUnidad = { "unit.assassin": { FUE: -9 } })],
      ["valor no entero", (c) => (c.ajustesUnidad = { "unit.assassin": { FUE: -0.5 } })],
    ];
    const salida: Record<string, boolean> = {};
    for (const [nombre, mutar] of casos) {
      const c = clone(real.config);
      mutar(c);
      const r = parseSendaConfig(c);
      salida[nombre] = r.ok;
      expect(r.ok, nombre).toBe(false);
    }
    // Una unidad que no está en el catálogo: la configuración se lee, pero la senda no se crea.
    const fantasma = withConfig(real, (c) => {
      c.ajustesUnidad = { "unit.no_existe": { FUE: -1 } };
    });
    const r = createRun(fantasma, { seed: 1, companyId: real.config.companias[0]?.id ?? "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("CONFIG_INVALIDA");
    salida["unidad inexistente"] = r.ok;
    // Suelo en 0.
    const base = real.catalog.units["unit.assassin"];
    if (!base) throw new Error("sin asesino");
    const u = withUnitAdjustments(real.catalog.units, { "unit.assassin": { MOV: -5 } });
    expect(u["unit.assassin"]?.baseAttrs.MOV).toBe(Math.max(0, base.baseAttrs.MOV - 5));
    expect(withUnitAdjustments(real.catalog.units, undefined)).toBe(real.catalog.units);
    evidence("TC-846", "rechazos.json", salida);
  });
});
