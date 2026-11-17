// Contrato de F4 (ESP-006 §3.1): esquemas del paquete de unidad, FieldError y point-buy provisional.
// Data set DS-006: tests/data/f4/unit-bundle-{valido,invalido}.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECT, migratedRaw } from "../test/support";
import { loadCatalog } from "./catalog";
import { minUnitCost } from "./pointBuy";
import { SpellSchema, RulesConfigSchema } from "./schema";
import { UnitBundleSchema, fieldPath, renameBundleIds, withBundle } from "./unitBundle";
import { validateUnitBundle } from "./unitValidation";

const dataset = (name: string): unknown =>
  JSON.parse(readFileSync(join(PROJECT, "tests/data/f4", name), "utf8")) as unknown;

function catalog() {
  const r = loadCatalog(migratedRaw());
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.catalog;
}

describe("ESP-006 §3.1 contrato del paquete de unidad", () => {
  it("acepta una unidad nueva con un arma nueva draft.*", () => {
    const cat = catalog();
    const r = validateUnitBundle(dataset("unit-bundle-valido.json"), cat);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.resolved.unit.actions).toEqual(["draft.ballesta", "weapon.knife"]);
    expect(r.resolved.unit.supportId).toBeUndefined();
    expect(r.resolved.weapons[0]?.reach).toEqual({ kind: "manhattan", min: 2, max: 4 });
    // Point-buy real (DEC-038): el coste declarado del data set cubre el mínimo.
    expect(r.minCost).toBeGreaterThan(0);
    expect(r.minCost).toBeLessThanOrEqual(r.resolved.unit.baseCost);
    expect(r.breakdown.total).toBe(r.minCost);
    expect(minUnitCost(r.resolved.unit, withBundle(cat, r.resolved))).toBe(r.minCost);
  });

  it("rechaza un paquete inválido con FieldError en la ruta del campo", () => {
    const r = validateUnitBundle(dataset("unit-bundle-invalido.json"), catalog());
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const paths = r.errors.map((e) => e.path);
    expect(paths).toContain("unit.baseAttrs.ATQ");
    expect(paths).toContain("weapons[0].strength");
    expect(r.errors.every((e) => e.code === "ESQUEMA" && e.message.length > 0)).toBe(true);
  });

  it("un borrador de arma sin id draft.* no pasa el esquema", () => {
    const b = dataset("unit-bundle-valido.json") as { weapons: { id: string }[] };
    b.weapons = b.weapons.map((w) => ({ ...w, id: "weapon.ballesta" }));
    expect(UnitBundleSchema.safeParse(b).success).toBe(false);
  });

  it("renameBundleIds sustituye los ids draft.* y sus referencias", () => {
    const r = validateUnitBundle(dataset("unit-bundle-valido.json"), catalog());
    if (!r.ok) throw new Error("se esperaba válido");
    const named = renameBundleIds(r.resolved, (id, kind) => `${kind}.p1_${id.slice(6)}`);
    expect(named.unit.id).toBe("unit.p1_unit");
    expect(named.unit.actions).toEqual(["weapon.p1_ballesta", "weapon.knife"]);
    expect(named.unit.counterAction).toBe("weapon.knife");
    expect(named.weapons[0]?.id).toBe("weapon.p1_ballesta");
  });

  it("fieldPath formatea índices y claves", () => {
    expect(fieldPath(["unit", "baseAttrs", "ATQ"])).toBe("unit.baseAttrs.ATQ");
    expect(fieldPath(["weapons", 0, "strength"])).toBe("weapons[0].strength");
    expect(fieldPath([])).toBe("");
  });

  it("castUt es opcional (1..30) y rules.pointBuy/balance son opcionales", () => {
    const spell = migratedRaw().spells["spell.magic_missile"] as Record<string, unknown>;
    expect(SpellSchema.safeParse(spell).success).toBe(true);
    expect(SpellSchema.safeParse({ ...spell, castUt: 12 }).success).toBe(true);
    expect(SpellSchema.safeParse({ ...spell, castUt: 31 }).success).toBe(false);
    expect(RulesConfigSchema.safeParse(migratedRaw().rules).success).toBe(true);
    const raw = migratedRaw();
    raw.spells["spell.magic_missile"].castUt = 9;
    const r = loadCatalog(raw);
    expect(r.ok && r.catalog.spells["spell.magic_missile"]?.castUt).toBe(9);
  });
});
