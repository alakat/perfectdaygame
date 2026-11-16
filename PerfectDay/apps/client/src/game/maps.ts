/**
 * Mapas Tiled del MVP empaquetados en el cliente (HU-020, T3.6). La sala anuncia `availableMaps`
 * y `mapId`; el cliente dibuja el mapa con el mismo .tmj de packages/content (mismo id).
 */
import { loadTiledMap, type GameMap } from "@perfectday/content";
import original from "../../../../packages/content/data/maps/original-10x10.tmj?raw";
import vado from "../../../../packages/content/data/maps/vado-12x9.tmj?raw";
import colinas from "../../../../packages/content/data/maps/colinas-14x10.tmj?raw";
import { loadContent } from "./setup";

const RAW = [original, vado, colinas];

let cache: ReadonlyMap<string, GameMap> | null = null;

export function bundledMaps(): ReadonlyMap<string, GameMap> {
  if (cache) return cache;
  const { catalog } = loadContent();
  const m = new Map<string, GameMap>();
  for (const raw of RAW) {
    const map = loadTiledMap(JSON.parse(raw) as unknown, catalog);
    m.set(map.id, map);
  }
  cache = m;
  return m;
}

export function mapById(id: string | null | undefined): GameMap | null {
  return id ? (bundledMaps().get(id) ?? null) : null;
}
