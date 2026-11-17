// F4 carril S (ESP-006 T4.1/T4.2, DEC-037, DEC-038): point-buy y validación completa del paquete de unidad.
// Data sets DS-006 y DS-007: tests/data/f4/*.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECT, evidence, migratedRaw } from "../test/support";
import { catalogHash, loadCatalog } from "./catalog";
import { costBreakdown, minUnitCost, shapeCellCount, spellValue } from "./pointBuy";
import type { Catalog } from "./types";
import { withBundle } from "./unitBundle";
import { blockedWord, validateUnitBundle } from "./unitValidation";

const dataset = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(PROJECT, "tests/data/f4", name), "utf8")) as Record<string, unknown>;

function catalog(): Catalog {
  const r = loadCatalog(migratedRaw());
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.catalog;
}

const codes = (r: ReturnType<typeof validateUnitBundle>) =>
  r.ok ? [] : r.errors.map((e) => `${e.path}:${e.code}`);

describe("HU-018 point-buy (DEC-038)", () => {
  it("TC-136 las 8 unidades originales tienen un coste mínimo a ±15 % de su baseCost", () => {
    const cat = catalog();
    const rows = Object.values(cat.units).map((u) => {
      const min = minUnitCost(u, cat);
      return {
        unitId: u.id,
        baseCost: u.baseCost,
        minCost: min,
        desviacionPct: Math.round(((min - u.baseCost) / u.baseCost) * 1000) / 10,
      };
    });
    evidence("TC-136", "originales-point-buy.json", { pointBuy: cat.rules.pointBuy, rows });
    expect(rows).toHaveLength(8);
    for (const r of rows) expect(Math.abs(r.desviacionPct), r.unitId).toBeLessThanOrEqual(15);
  });

  it("TC-136 declarar un coste base inferior al mínimo se rechaza con COSTE_INSUFICIENTE y el mínimo", () => {
    const r = validateUnitBundle(dataset("unit-bundle-coste-insuficiente.json"), catalog());
    evidence("TC-136", "coste-insuficiente.json", r);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const e = r.errors.find((x) => x.code === "COSTE_INSUFICIENTE");
    expect(e?.path).toBe("unit.baseCost");
    const ok = validateUnitBundle(dataset("unit-bundle-valido.json"), catalog());
    if (!ok.ok) throw new Error("se esperaba válido");
    expect(e?.message).toContain(`(${ok.minCost})`);
  });

  it("TC-135 el desglose suma el total y el mismo catálogo serializado (GET /catalog) da el mismo mínimo", () => {
    const cat = catalog();
    const viaJson = JSON.parse(JSON.stringify(cat)) as Catalog; // lo que recibe el cliente
    expect(catalogHash(viaJson)).toBe(catalogHash(cat));
    const filas = Object.values(cat.units).map((u) => {
      const b = costBreakdown(u, cat);
      const parts =
        b.base +
        Object.values(b.attrs).reduce((x, y) => x + y, 0) +
        b.actions.reduce((x, a) => x + a.cost, 0) +
        (b.counterAction?.cost ?? 0) +
        (b.support?.cost ?? 0);
      expect(parts, u.id).toBe(b.total);
      expect(costBreakdown(viaJson.units[u.id] as typeof u, viaJson)).toEqual(b);
      return { unitId: u.id, breakdown: b };
    });
    // El mínimo de un paquete en el editor (cliente) = el del servidor: misma función, mismos datos.
    const v = validateUnitBundle(dataset("unit-bundle-valido.json"), viaJson);
    const w = validateUnitBundle(dataset("unit-bundle-valido.json"), cat);
    if (!v.ok || !w.ok) throw new Error("se esperaba válido");
    expect(v.minCost).toBe(w.minCost);
    expect(minUnitCost(v.resolved.unit, withBundle(viaJson, v.resolved))).toBe(w.minCost);
    evidence("TC-135", "desgloses.json", { filas, paqueteValido: w.breakdown });
  });

  it("TC-135 sin rules.pointBuy no hay coste mínimo (error claro) y un hechizo inservible no abarata", () => {
    const cat = catalog();
    const sinPb = { ...cat, rules: { ...cat.rules, pointBuy: undefined } } as unknown as Catalog;
    const mage = cat.units["unit.mage"];
    if (!mage) throw new Error("falta el mago");
    expect(() => minUnitCost(mage, sinPb)).toThrow(/rules.pointBuy/);
    // Un hechizo con 1000 PM tiene valor negativo, pero la acción cuenta 0: la unidad no se abarata.
    const pb = cat.rules.pointBuy;
    const missile = cat.spells["spell.heal"];
    if (!pb || !missile) throw new Error("faltan datos");
    const caro = { ...missile, id: "spell.caro", pmCost: 1000 };
    expect(spellValue(caro, pb, 8)).toBeLessThan(0);
    const conCaro = {
      ...cat,
      spells: { ...cat.spells, "spell.caro": caro },
      units: { ...cat.units, "unit.mage": { ...mage, actions: [...mage.actions, "spell.caro"] } },
    };
    expect(minUnitCost(conCaro.units["unit.mage"], conCaro)).toBe(minUnitCost(mage, cat));
  });

  it("TC-135 casillas de las formas originales (alcance para el point-buy)", () => {
    expect(shapeCellCount({ kind: "cross", min: 1, max: 1 })).toBe(4);
    expect(shapeCellCount({ kind: "cross", min: 1, max: 2 })).toBe(8);
    expect(
      shapeCellCount({
        kind: "manhattan",
        min: 2,
        max: 3,
        exclude: [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ],
      }),
    ).toBe(16);
  });
});

describe("REQ-023 validación completa del paquete de unidad (DEC-037)", () => {
  it("TC-306 el filtro de nombres y descripciones rechaza palabras de la lista (también con cifras)", () => {
    expect(blockedWord("Ballestero del norte")).toBeNull();
    expect(blockedWord("M1erda")).toBe("mierda");
    expect(blockedWord("superGILIPOLLAS")).toBe("gilipollas");
    const r = validateUnitBundle(dataset("unit-bundle-nombre-prohibido.json"), catalog());
    evidence("TC-306", "nombre-prohibido.json", r);
    expect(codes(r)).toEqual(
      expect.arrayContaining([
        "unit.name:TEXTO_NO_PERMITIDO",
        "unit.description:TEXTO_NO_PERMITIDO",
      ]),
    );
    expect(validateUnitBundle(dataset("unit-bundle-valido.json"), catalog()).ok).toBe(true);
  });

  it("TC-307 solo se referencia el catálogo base y los borradores del propio paquete", () => {
    const r = validateUnitBundle(dataset("unit-bundle-referencia-ajena.json"), catalog());
    evidence("TC-307", "referencia-ajena.json", r);
    expect(codes(r)).toEqual(
      expect.arrayContaining([
        "unit.actions[0]:REFERENCIA_INEXISTENTE",
        "unit.counterAction:TIPO_REFERENCIA",
        "weapons[0].id:BORRADOR_SIN_USO",
      ]),
    );
    // Id de borrador repetido y apoyo usado como acción.
    const dup = dataset("unit-bundle-valido.json") as { weapons: unknown[] };
    dup.weapons = [dup.weapons[0], dup.weapons[0]];
    expect(codes(validateUnitBundle(dup, catalog()))).toContain("weapons[1].id:ID_DUPLICADO");
    const sup = dataset("unit-bundle-valido.json") as { unit: { actions: string[] } };
    sup.unit.actions = ["draft.ballesta", "support.shields"];
    expect(codes(validateUnitBundle(sup, catalog()))).toContain("unit.actions[1]:TIPO_REFERENCIA");
  });

  it("TC-307 un paquete con hechizos y apoyo nuevos es válido (camino feliz)", () => {
    const r = validateUnitBundle(dataset("unit-bundle-hechicera.json"), catalog());
    evidence("TC-307", "hechicera.json", r.ok ? { minCost: r.minCost, breakdown: r.breakdown } : r);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.resolved.spells.map((s) => s.castUt)).toEqual([10, 6]);
    expect(r.minCost).toBeLessThanOrEqual(40);
  });

  it("TC-308 los límites de rules.balance se aplican por campo", () => {
    const r = validateUnitBundle(dataset("unit-bundle-fuera-de-balance.json"), catalog());
    evidence("TC-308", "fuera-de-balance.json", r);
    expect(codes(r)).toEqual(
      expect.arrayContaining([
        "unit.baseAttrs.ATQ:LIMITE_BALANCE",
        "unit.baseAttrs:LIMITE_BALANCE",
      ]),
    );
    const forma = dataset("unit-bundle-valido.json") as {
      weapons: { reach: unknown; strength: number }[];
    };
    const w0 = forma.weapons[0];
    if (!w0) throw new Error("falta el arma");
    w0.reach = { kind: "square", min: 1, max: 5 }; // 120 casillas
    w0.strength = 9;
    expect(codes(validateUnitBundle(forma, catalog()))).toEqual(
      expect.arrayContaining([
        "weapons[0].reach:LIMITE_BALANCE",
        "weapons[0].strength:LIMITE_BALANCE",
      ]),
    );
    const inv = dataset("unit-bundle-valido.json") as { weapons: { reach: unknown }[] };
    if (inv.weapons[0]) inv.weapons[0].reach = { kind: "cross", min: 3, max: 1 };
    expect(codes(validateUnitBundle(inv, catalog()))).toContain("weapons[0].reach:FORMA_INVALIDA");
    // Dentro de los límites: el paquete válido pasa.
    expect(validateUnitBundle(dataset("unit-bundle-valido.json"), catalog()).ok).toBe(true);
  });
});
