import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildTmj } from "../scripts/migrate/migrate";
import { MAPS_DIR, evidence, migratedRaw } from "../test/support";
import { loadCatalog } from "./catalog";
import { TiledMapError, loadTiledMap, tryLoadTiledMap } from "./tiled";
import type { Catalog } from "./types";

function catalog(extra?: (raw: ReturnType<typeof migratedRaw>) => void): Catalog {
  const raw = migratedRaw();
  extra?.(raw);
  const r = loadCatalog(raw);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.catalog;
}

const readMap = (file: string): unknown => JSON.parse(readFileSync(join(MAPS_DIR, file), "utf8"));

describe("HU-020 jugar en mapas Tiled (cargador)", () => {
  it("TC-139 el mapa 10×10 original migrado carga con su terreno y sus zonas de despliegue A y B", () => {
    const map = loadTiledMap(readMap("original-10x10.tmj"), catalog(), {
      file: "original-10x10.tmj",
    });
    expect(map.id).toBe("map.original_10x10");
    expect([map.width, map.height]).toEqual([10, 10]);
    expect(map.terrain).toHaveLength(10);
    expect(map.terrain.every((row) => row.length === 10)).toBe(true);
    // battlefield.row.1 = "x--------x": rocas en x=0 y x=9 de la fila y=1 (x derecha, y abajo; DEC-010).
    expect(map.terrain[1]?.[0]).toBe("terrain.rock");
    expect(map.terrain[1]?.[1]).toBe("terrain.grass");
    expect(map.terrain[1]?.[9]).toBe("terrain.rock");
    // battlefield.row.6 = "x--xxx---x"
    expect(map.terrain[6]?.join(",")).toBe(
      "terrain.rock,terrain.grass,terrain.grass,terrain.rock,terrain.rock,terrain.rock,terrain.grass,terrain.grass,terrain.grass,terrain.rock",
    );
    expect(map.deployZones.A).toHaveLength(30);
    expect(map.deployZones.B).toHaveLength(30);
    expect(map.deployZones.A.every(([x]) => x <= 2)).toBe(true);
    expect(map.deployZones.B.every(([x]) => x >= 7)).toBe(true);
    // Las posiciones originales de las misiones caen dentro de las zonas.
    const missions = loadCatalog(migratedRaw());
    if (!missions.ok) throw new Error("catálogo inválido");
    for (const m of Object.values(missions.missions)) {
      expect(m.mapId).toBe(map.id);
      for (const side of ["A", "B"] as const) {
        for (const u of m.armies[side]) {
          expect(map.deployZones[side]).toContainEqual([u.x, u.y]);
        }
      }
    }
    evidence("TC-139", "mapa-original-10x10.json", {
      id: map.id,
      size: [map.width, map.height],
      terreno: map.terrain.map((r) =>
        r
          .map(
            (t) => ({ "terrain.grass": "-", "terrain.rock": "X", "terrain.tree": "T" })[t] ?? "?",
          )
          .join(""),
      ),
      zonas: map.deployZones,
    });
  });

  it("TC-139 todos los mapas del repositorio cargan sin errores", () => {
    const files = readdirSync(MAPS_DIR).filter((f) => f.endsWith(".tmj"));
    expect(files.length).toBeGreaterThanOrEqual(1);
    for (const f of files)
      expect(tryLoadTiledMap(readMap(f), catalog(), { file: f }).ok).toBe(true);
  });

  it("TC-139 un mapa no cuadrado de 12×9 carga con terrain[y][x]", () => {
    const rows = Array.from({ length: 9 }, (_, y) => (y === 8 ? "-----------X" : "------------"));
    const map = loadTiledMap(buildTmj("map.test_12x9", "Prueba", 12, 9, rows), catalog());
    expect([map.width, map.height]).toEqual([12, 9]);
    expect(map.terrain).toHaveLength(9);
    expect(map.terrain[0]).toHaveLength(12);
    expect(map.terrain[8]?.[11]).toBe("terrain.rock");
    expect(map.deployZones.B.every(([x]) => x >= 9)).toBe(true);
  });

  it("TC-137 un mapa con el terreno 'pantano' definido solo en datos carga sin código nuevo", () => {
    const tmj = buildTmj("map.swamp_3x1", "Pantano", 3, 1, ["-T-"]) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    tmj.tilesets[0].tiles[1].properties[0].value = "terrain.swamp";
    const cat = catalog((raw) => {
      raw.terrains["terrain.swamp"] = { name: "Pantano", moveCost: 2, passable: true };
    });
    const map = loadTiledMap(tmj, cat);
    expect(map.terrain).toEqual([["terrain.grass", "terrain.swamp", "terrain.grass"]]);
    expect(cat.terrains[map.terrain[0]?.[1] ?? ""]?.moveCost).toBe(2);
    expect(map.deployZones).toEqual({ A: [[0, 0]], B: [[2, 0]] });
  });

  it("TC-140 un mapa con un terreno inexistente y otro sin capa de zonas se rechazan con TERRENO_DESCONOCIDO y SIN_ZONAS", () => {
    const cat = catalog();
    const unknown = readMap("original-10x10.tmj") as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    unknown.tilesets[0].tiles[2].properties[0].value = "terrain.lava";
    const r1 = tryLoadTiledMap(unknown, cat, { file: "lava.tmj" });
    expect(r1.ok).toBe(false);
    if (!r1.ok) {
      expect(r1.errors.map((e) => e.code)).toEqual(["TERRENO_DESCONOCIDO"]);
      expect(r1.errors[0]).toMatchObject({ file: "lava.tmj", path: "layers.0.data.10" });
      expect(r1.errors[0]?.message).toContain("terrain.lava");
    }

    const noZones = readMap("original-10x10.tmj") as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    noZones.layers = noZones.layers.filter((l: { name: string }) => l.name !== "deploy");
    const r2 = tryLoadTiledMap(noZones, cat, { file: "sin-zonas.tmj" });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(new Set(r2.errors.map((e) => e.code))).toEqual(new Set(["SIN_ZONAS"]));

    expect(() => loadTiledMap(noZones, cat)).toThrow(TiledMapError);
    evidence("TC-140", "errores.json", {
      lava: r1.ok ? [] : r1.errors,
      sinZonas: r2.ok ? [] : r2.errors,
    });
  });

  it("TC-140 tamaño incoherente, gid vacío, zonas solapadas o fuera del mapa y formatos no soportados se rechazan", () => {
    const cat = catalog();
    const base = () => readMap("original-10x10.tmj") as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const codes = (m: unknown) => {
      const r = tryLoadTiledMap(m, cat);
      return r.ok ? [] : r.errors.map((e) => e.code);
    };

    const short = base();
    short.layers[0].data.pop();
    expect(codes(short)).toContain("TAMANO_INCOHERENTE");

    const wide = base();
    wide.width = 11;
    expect(codes(wide)).toContain("TAMANO_INCOHERENTE");

    const empty = base();
    empty.layers[0].data[0] = 0;
    expect(codes(empty)).toContain("TERRENO_DESCONOCIDO");

    const overlap = base();
    overlap.layers[1].objects[1].x = 0;
    expect(codes(overlap)).toContain("ZONAS_SOLAPADAS");

    const outside = base();
    outside.layers[1].objects[1].x = 300;
    expect(codes(outside)).toContain("ZONA_FUERA_DE_MAPA");

    const iso = base();
    iso.orientation = "isometric";
    expect(codes(iso)).toContain("FORMATO_NO_SOPORTADO");

    const noId = base();
    noId.properties = [];
    expect(codes(noId)).toContain("SIN_ID");

    expect(codes("{roto")).toEqual(["JSON_INVALIDO"]);
    expect(codes({})).toContain("FORMATO");
  });
});
