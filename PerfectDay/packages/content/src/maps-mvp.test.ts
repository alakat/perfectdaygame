// T3.6: los 3 mapas del MVP (original 10×10 y dos nuevos no cuadrados) cargan con sus zonas (HU-020, REQ-051).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MAPS_DIR, evidence, migratedRaw } from "../test/support";
import { loadCatalog } from "./catalog";
import { loadTiledMap } from "./tiled";

const r = loadCatalog(migratedRaw());
if (!r.ok) throw new Error("catálogo inválido");
const catalog = r.catalog;

const MVP = [
  { file: "original-10x10.tmj", id: "map.original_10x10", size: [10, 10] },
  { file: "vado-12x9.tmj", id: "map.vado_12x9", size: [12, 9] },
  { file: "colinas-14x10.tmj", id: "map.colinas_14x10", size: [14, 10] },
] as const;

describe("HU-020 mapas del MVP", () => {
  it("TC-139 los 3 mapas del MVP cargan con dimensiones correctas y 2 zonas de despliegue", () => {
    const resumen = MVP.map(({ file, id, size }) => {
      const map = loadTiledMap(JSON.parse(readFileSync(join(MAPS_DIR, file), "utf8")), catalog, {
        file,
      });
      expect(map.id).toBe(id);
      expect([map.width, map.height]).toEqual(size);
      expect(map.terrain).toHaveLength(map.height);
      expect(map.terrain.every((row) => row.length === map.width)).toBe(true);
      // Zonas: 3 columnas por bando, sin solapes, en los extremos opuestos del mapa.
      expect(map.deployZones.A).toHaveLength(3 * map.height);
      expect(map.deployZones.B).toHaveLength(3 * map.height);
      expect(map.deployZones.A.every(([x]) => x <= 2)).toBe(true);
      expect(map.deployZones.B.every(([x]) => x >= map.width - 3)).toBe(true);
      // Todo el terreno de las zonas es transitable (despliegue posible en cualquier casilla).
      for (const [x, y] of [...map.deployZones.A, ...map.deployZones.B])
        expect(catalog.terrains[map.terrain[y]?.[x] ?? ""]?.passable).toBe(true);
      return {
        id: map.id,
        nombre: map.name,
        tamano: `${map.width}×${map.height}`,
        zonaA: map.deployZones.A.length,
        zonaB: map.deployZones.B.length,
        terreno: map.terrain.map((row) =>
          row
            .map(
              (t) => ({ "terrain.grass": "-", "terrain.rock": "X", "terrain.tree": "T" })[t] ?? "?",
            )
            .join(""),
        ),
      };
    });
    evidence("TC-139", "mapas-mvp.json", resumen);
  });
});
