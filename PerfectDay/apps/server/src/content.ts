// T2.2: contenido del vertical slice (catálogo migrado + mapa 10×10 original) y resolutor por hash para la repetición.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, loadTiledMap, type Catalog, type GameMap } from "@perfectday/content";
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
  readonly map: GameMap;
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
  return { catalog: loaded.catalog, catalogHash: loaded.hash, map };
}

export function resolverFor(...contents: readonly LoadedContent[]): ContentResolver {
  return {
    catalog: (hash) => contents.find((c) => c.catalogHash === hash)?.catalog,
    map: (id) => contents.find((c) => c.map.id === id)?.map,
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
