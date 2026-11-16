// T2.2: contenido del vertical slice (catálogo migrado + mapa 10×10 original) y resolutor por hash para la repetición.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadCatalog,
  loadTiledMap,
  tryLoadTiledMap,
  type Catalog,
  type GameMap,
} from "@perfectday/content";
import type { ArmyInput } from "@perfectday/rules-core";

/** packages/content/data (se puede sustituir con PD_CONTENT_DIR). */
export const DEFAULT_CONTENT_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../packages/content/data",
);

export const VERTICAL_SLICE_MAP = "maps/original-10x10.tmj";

/**
 * Vertical slice (HU-021): 2 unidades fijas por bando, ejércitos espejo, rango 1.
 * Soldado (cuerpo a cuerpo) + arquero (a distancia): con la IA, 40/40 partidas terminan (~50 eventos).
 */
export const VERTICAL_SLICE_UNITS = ["unit.soldier", "unit.archer"] as const;

export interface LoadedContent {
  readonly catalog: Catalog;
  /** Hash del catálogo resuelto (ESP-004 §4.5): se registra en cada partida. */
  readonly catalogHash: string;
  /** Mapa por defecto (el 10×10 original): vertical slice y elección automática al expirar la fase MAPA. */
  readonly map: GameMap;
  /** T3.3: todos los mapas válidos de maps/*.tmj por id (listado dinámico al arrancar). */
  readonly maps: ReadonlyMap<string, GameMap>;
  /** Mapas inválidos que se han descartado (fichero y motivo), para el log de arranque. */
  readonly skippedMaps: readonly { file: string; reason: string }[];
}

/** Resolutor de contenido para la repetición: hash de catálogo → catálogo, id de mapa → mapa. */
export interface ContentResolver {
  catalog(hash: string): Catalog | undefined;
  map(id: string): GameMap | undefined;
}

export function loadContent(dir = DEFAULT_CONTENT_DIR): LoadedContent {
  const loaded = loadCatalog(JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8")), {
    file: "catalog.json",
  });
  if (!loaded.ok) throw new Error(`catálogo inválido: ${JSON.stringify(loaded.errors)}`);
  const map = loadTiledMap(
    JSON.parse(readFileSync(join(dir, VERTICAL_SLICE_MAP), "utf8")),
    loaded.catalog,
  );
  // T3.3: cualquier .tmj de maps/ (el carril de cliente añade mapas nuevos sin tocar código).
  const maps = new Map<string, GameMap>([[map.id, map]]);
  const skippedMaps: { file: string; reason: string }[] = [];
  const mapDir = join(dir, "maps");
  const files = existsSync(mapDir)
    ? readdirSync(mapDir)
        .filter((f) => f.endsWith(".tmj"))
        .sort()
    : [];
  for (const file of files) {
    try {
      const r = tryLoadTiledMap(
        JSON.parse(readFileSync(join(mapDir, file), "utf8")),
        loaded.catalog,
        {
          file,
        },
      );
      if (!r.ok) {
        skippedMaps.push({
          file,
          reason: r.errors.map((e) => `${e.code} ${e.message}`).join("; "),
        });
      } else if (maps.has(r.map.id) && `maps/${file}` !== VERTICAL_SLICE_MAP) {
        skippedMaps.push({ file, reason: `id duplicado ${r.map.id}` });
      } else {
        maps.set(r.map.id, r.map);
      }
    } catch (e) {
      skippedMaps.push({ file, reason: String(e) });
    }
  }
  return { catalog: loaded.catalog, catalogHash: loaded.hash, map, maps, skippedMaps };
}

/** Lista de mapas para la preparación (id y nombre), el mapa por defecto primero y el resto por nombre. */
export function mapList(content: LoadedContent): { id: string; name: string }[] {
  return [...content.maps.values()]
    .sort((a, b) =>
      a.id === content.map.id ? -1 : b.id === content.map.id ? 1 : a.name.localeCompare(b.name),
    )
    .map((m) => ({ id: m.id, name: m.name }));
}

export function resolverFor(...contents: readonly LoadedContent[]): ContentResolver {
  return {
    catalog: (hash) => contents.find((c) => c.catalogHash === hash)?.catalog,
    map: (id) => contents.find((c) => c.maps.has(id))?.maps.get(id),
  };
}

/** Ejércitos espejo del vertical slice en las primeras casillas de cada zona de despliegue. */
export function verticalSliceArmies(map: GameMap): ArmyInput[] {
  return (["A", "B"] as const).map((side) => {
    const zone = [...map.deployZones[side]].sort((p, q) => p[1] - q[1] || p[0] - q[0]);
    return {
      side,
      units: VERTICAL_SLICE_UNITS.map((unitId, k) => {
        const pos = zone[side === "A" ? k : zone.length - 1 - k];
        if (!pos) throw new Error(`zona de despliegue ${side} insuficiente`);
        return { unitId, rank: 1, pos };
      }),
    };
  });
}
