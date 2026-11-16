// T3.6: los mapas Tiled nuevos son jugables: el simulador IA contra IA termina partidas en ellos (HU-020).
import { readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadTiledMap } from "@perfectday/content";
import { mirrorArmies, simulate } from "../src";
import { evidence, migratedCatalog } from "./support";

const MAPS = resolve(dirname(fileURLToPath(import.meta.url)), "../../content/data/maps");
const catalog = migratedCatalog();
const ARMIES = [
  ["unit.soldier", "unit.archer", "unit.lancer", "unit.goliath", "unit.healer"],
  ["unit.mage", "unit.assassin", "unit.druid", "unit.soldier"],
];
const SEEDS = Array.from({ length: 20 }, (_, k) => k + 1);

describe("HU-020 mapas Tiled nuevos jugables (T3.6)", () => {
  for (const file of ["vado-12x9.tmj", "colinas-14x10.tmj"]) {
    it(`TC-139 el simulador termina partidas IA contra IA en ${file} sin ATASCADA`, () => {
      const map = loadTiledMap(JSON.parse(readFileSync(join(MAPS, file), "utf8")), catalog, {
        file,
      });
      const resultados = ARMIES.flatMap((army) =>
        SEEDS.map((seed) => simulate(catalog, map, mirrorArmies(map, army), seed)),
      );
      evidence(
        "TC-139",
        `simulacion-${map.id}.json`,
        resultados.map((r) => ({
          seed: r.seed,
          status: r.status,
          winner: r.winner,
          eventos: r.eventCount,
          ut: r.finalTime,
        })),
      );
      expect(resultados.filter((r) => r.status !== "TERMINADA").map((r) => r.reason)).toEqual([]);
      expect(resultados.every((r) => r.winner === "A" || r.winner === "B")).toBe(true);
    }, 60_000);
  }
});
