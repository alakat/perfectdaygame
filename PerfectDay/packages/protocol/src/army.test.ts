// T3.3: módulo compartido de ejército y despliegue (REQ-024, REQ-033, REQ-034).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, loadTiledMap, type Catalog, type GameMap } from "@perfectday/content";
import { createRng, nextFloat } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import {
  armyCost,
  autoDeploy,
  randomArmy,
  unitCost,
  validateArmy,
  validateDeployment,
} from "./army";
import { DEFAULT_ARMY_RULES, type Army } from "./lobby";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../content/data");
const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) throw new Error("catálogo inválido");
const catalog: Catalog = loaded.catalog;
const map: GameMap = loadTiledMap(
  JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
  catalog,
);
const army = (...u: [string, number][]): Army => ({
  units: u.map(([unitId, rank]) => ({ unitId: `unit.${unitId}`, rank })),
});

describe("T3.3 coste y validación de ejército", () => {
  it("coste = base × multiplicador del rango, redondeado (REQ-024)", () => {
    expect(unitCost(catalog, "unit.soldier", 1)).toBe(10);
    expect(unitCost(catalog, "unit.archer", 2)).toBe(22); // 21,6
    expect(unitCost(catalog, "unit.goliath", 4)).toBe(27);
    expect(unitCost(catalog, "unit.mage", 6)).toBe(50);
    expect(unitCost(catalog, "unit.nada", 1)).toBeNull();
    expect(unitCost(catalog, "unit.soldier", 7)).toBeNull();
  });

  it("TC-154 [módulo] 4 unidades con un capitán por 98 puntos son válidas", () => {
    const a = army(["goliath", 4], ["archer", 1], ["archer", 3], ["assassin", 3]);
    expect(armyCost(catalog, a)).toBe(98);
    expect(validateArmy(catalog, a, DEFAULT_ARMY_RULES)).toEqual({ ok: true, cost: 98 });
  });

  it("TC-155 [módulo] presupuesto, héroes, clase, número y referencias inválidas devuelven todos sus códigos", () => {
    const over = validateArmy(
      catalog,
      army(["mage", 5], ["archer", 3], ["goliath", 3], ["lancer", 1]),
      DEFAULT_ARMY_RULES,
    );
    expect(over).toMatchObject({ ok: false, cost: 104 });
    expect(!over.ok && over.errors.map((e) => e.code)).toEqual(["PRESUPUESTO_SUPERADO"]);
    const heroes = validateArmy(
      catalog,
      army(["soldier", 5], ["lancer", 5], ["healer", 5]),
      DEFAULT_ARMY_RULES,
    );
    expect(!heroes.ok && heroes.errors.map((e) => e.code)).toEqual(["DEMASIADOS_HEROES"]);
    const many = validateArmy(
      catalog,
      army(...Array.from({ length: 9 }, (): [string, number] => ["soldier", 1])),
      DEFAULT_ARMY_RULES,
    );
    expect(!many.ok && many.errors.map((e) => e.code).sort()).toEqual([
      "DEMASIADAS_DE_UNA_CLASE",
      "DEMASIADAS_UNIDADES",
    ]);
    const bad = validateArmy(catalog, army(["dragon", 1], ["soldier", 9]), DEFAULT_ARMY_RULES);
    expect(!bad.ok && bad.errors.map((e) => [e.code, e.index])).toEqual([
      ["UNIDAD_DESCONOCIDA", 0],
      ["RANGO_INVALIDO", 1],
    ]);
    const few = validateArmy(catalog, army(["soldier", 1]), DEFAULT_ARMY_RULES);
    expect(!few.ok && few.errors.map((e) => e.code)).toEqual(["POCAS_UNIDADES"]);
  });

  it("randomArmy es válido y determinista con la misma secuencia aleatoria", () => {
    const seq = (seed: number) => {
      let rng = createRng(seed);
      return () => {
        const [x, next] = nextFloat(rng);
        rng = next;
        return x;
      };
    };
    for (let seed = 1; seed <= 30; seed++) {
      const a = randomArmy(catalog, DEFAULT_ARMY_RULES, seq(seed));
      expect(validateArmy(catalog, a, DEFAULT_ARMY_RULES).ok, `semilla ${seed}`).toBe(true);
      expect(randomArmy(catalog, DEFAULT_ARMY_RULES, seq(seed))).toEqual(a);
    }
    const tight = { ...DEFAULT_ARMY_RULES, budget: 20, minUnits: 2, maxUnits: 2 };
    expect(
      validateArmy(
        catalog,
        randomArmy(catalog, tight, () => 0.99),
        tight,
      ).ok,
    ).toBe(true);
  });
});

describe("T3.3 despliegue por zonas", () => {
  it("autoDeploy es determinista, dentro de la zona y sin repetir casillas", () => {
    const a = autoDeploy(catalog, map, "A", 8);
    const b = autoDeploy(catalog, map, "B", 8);
    expect(autoDeploy(catalog, map, "A", 8)).toEqual(a);
    expect(validateDeployment(catalog, map, "A", 8, a)).toEqual({ ok: true });
    expect(validateDeployment(catalog, map, "B", 8, b)).toEqual({ ok: true });
    expect(a[0]?.[0]).toBe(2); // frente: la columna de la zona A más cercana al centro
    expect(() => autoDeploy(catalog, map, "A", 31)).toThrow();
  });

  it("TC-157 [módulo] número, fuera de zona, no transitable y ocupada se informan con la casilla", () => {
    const wallMap: GameMap = {
      ...map,
      terrain: map.terrain.map((row, y) => row.map((t, x) => (x === 0 && y === 0 ? "wall" : t))),
    };
    const wallCatalog: Catalog = {
      ...catalog,
      terrains: {
        ...catalog.terrains,
        wall: { id: "wall", name: "Muro", moveCost: 1, passable: false, tags: [] },
      },
    };
    const r = validateDeployment(wallCatalog, wallMap, "A", 4, [
      [9, 9],
      [0, 0],
      [1, 1],
      [1, 1],
    ]);
    expect(!r.ok && r.errors.map((e) => [e.reason, e.cell])).toEqual([
      ["FUERA_DE_ZONA", [9, 9]],
      ["NO_TRANSITABLE", [0, 0]],
      ["OCUPADA", [1, 1]],
    ]);
    const n = validateDeployment(catalog, map, "A", 2, [[0, 0]]);
    expect(!n.ok && n.errors.map((e) => e.reason)).toEqual(["NUMERO"]);
    expect(autoDeploy(wallCatalog, wallMap, "A", 29)).not.toContainEqual([0, 0]);
  });
});
