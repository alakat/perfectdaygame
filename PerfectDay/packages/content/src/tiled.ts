/**
 * Cargador de mapas Tiled JSON (.tmj) → GameMap (HU-020, REQ-051, DEC-010).
 *
 * Convenciones del mapa (ver data/maps/README en el informe de migración):
 *  - Mapa ortogonal, finito, con propiedades de mapa `id` ("map.<nombre>") y `name`.
 *  - Capa de tiles `terrain`: cada tile del tileset EMBEBIDO declara la propiedad `terrain` = id de Terrain del catálogo.
 *  - Capa de objetos `deploy`: rectángulos con propiedad `side` = "A" | "B" (o nombre "A"/"B"), en píxeles;
 *    una casilla pertenece a la zona si su centro cae dentro del rectángulo.
 *  - Coordenadas: x a la derecha, y hacia abajo; terrain[y][x] (DEC-010).
 */
import { z } from "zod";
import type { Catalog, GameMap, Id, Side } from "./types";

export type MapErrorCode =
  | "JSON_INVALIDO"
  | "FORMATO"
  | "FORMATO_NO_SOPORTADO"
  | "SIN_ID"
  | "SIN_CAPA_TERRENO"
  | "TAMANO_INCOHERENTE"
  | "TERRENO_DESCONOCIDO"
  | "SIN_ZONAS"
  | "ZONA_FUERA_DE_MAPA"
  | "ZONAS_SOLAPADAS";

export interface MapError {
  readonly file?: string;
  readonly path: string;
  readonly code: MapErrorCode;
  readonly message: string;
}

export class TiledMapError extends Error {
  constructor(readonly errors: readonly MapError[]) {
    super(errors.map((e) => `${e.code} ${e.path}: ${e.message}`).join("; "));
    this.name = "TiledMapError";
  }
}

export type LoadMapResult =
  | { readonly ok: true; readonly map: GameMap }
  | { readonly ok: false; readonly errors: readonly MapError[] };

const property = z.looseObject({
  name: z.string(),
  type: z.string().optional(),
  value: z.unknown(),
});
const properties = z.array(property).optional();

const tileset = z.looseObject({
  firstgid: z.number().int().min(1),
  source: z.string().optional(),
  tiles: z.array(z.looseObject({ id: z.number().int().min(0), properties })).optional(),
});

const tileLayer = z.looseObject({
  type: z.literal("tilelayer"),
  name: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  data: z.array(z.number().int().min(0)),
});

const objectLayer = z.looseObject({
  type: z.literal("objectgroup"),
  name: z.string(),
  objects: z.array(
    z.looseObject({
      name: z.string().optional(),
      x: z.number(),
      y: z.number(),
      width: z.number().min(0),
      height: z.number().min(0),
      properties,
    }),
  ),
});

const otherLayer = z.looseObject({ type: z.string(), name: z.string() });

const TiledMapSchema = z.looseObject({
  type: z.literal("map").optional(),
  orientation: z.string(),
  infinite: z.boolean().optional(),
  width: z.number().int().min(1).max(100),
  height: z.number().int().min(1).max(100),
  tilewidth: z.number().int().min(1),
  tileheight: z.number().int().min(1),
  properties,
  tilesets: z.array(tileset),
  layers: z.array(z.union([tileLayer, objectLayer, otherLayer])),
});

type Props = z.output<typeof properties>;
const prop = (props: Props, name: string): unknown => props?.find((p) => p.name === name)?.value;

/** Flags de volteo de Tiled en los 3-4 bits altos del gid. */
const GID_MASK = 0x0fffffff;

export interface LoadMapOptions {
  readonly file?: string;
}

export function tryLoadTiledMap(
  json: unknown,
  catalog: Catalog,
  options: LoadMapOptions = {},
): LoadMapResult {
  const errors: MapError[] = [];
  const err = (path: string, code: MapErrorCode, message: string) => {
    errors.push(
      options.file === undefined
        ? { path, code, message }
        : { file: options.file, path, code, message },
    );
  };

  let input = json;
  if (typeof json === "string") {
    try {
      input = JSON.parse(json) as unknown;
    } catch (e) {
      err("", "JSON_INVALIDO", `JSON mal formado: ${(e as Error).message}`);
      return { ok: false, errors };
    }
  }

  const parsed = TiledMapSchema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues)
      err(issue.path.map(String).join("."), "FORMATO", issue.message);
    return { ok: false, errors };
  }
  const m = parsed.data;

  if (m.orientation !== "orthogonal" || m.infinite === true) {
    err(
      "orientation",
      "FORMATO_NO_SOPORTADO",
      "solo se admiten mapas ortogonales y finitos (la isometría es de presentación, DEC-020)",
    );
  }

  const id = prop(m.properties, "id");
  const name = prop(m.properties, "name");
  if (typeof id !== "string" || !/^map\.[a-z0-9][a-z0-9_-]*$/.test(id)) {
    err(
      "properties.id",
      "SIN_ID",
      'el mapa necesita la propiedad "id" con la forma "map.<nombre>"',
    );
  }

  // gid → id de terreno
  const gidTerrain = new Map<number, string>();
  m.tilesets.forEach((ts, i) => {
    if (ts.source !== undefined) {
      err(
        `tilesets.${i}.source`,
        "FORMATO_NO_SOPORTADO",
        "los tilesets externos no se admiten; embébelo en el mapa",
      );
      return;
    }
    for (const t of ts.tiles ?? []) {
      const terrain = prop(t.properties, "terrain");
      if (typeof terrain === "string") gidTerrain.set(ts.firstgid + t.id, terrain);
    }
  });

  const layerIndex = m.layers.findIndex((l) => l.type === "tilelayer" && l.name === "terrain");
  const terrainLayer = layerIndex >= 0 ? tileLayer.safeParse(m.layers[layerIndex]) : undefined;
  const terrain: Id[][] = [];
  if (!terrainLayer?.success) {
    err("layers", "SIN_CAPA_TERRENO", 'falta la capa de tiles "terrain"');
  } else {
    const layer = terrainLayer.data;
    const lp = `layers.${layerIndex}`;
    if (
      layer.width !== m.width ||
      layer.height !== m.height ||
      layer.data.length !== m.width * m.height
    ) {
      err(
        `${lp}.data`,
        "TAMANO_INCOHERENTE",
        `la capa mide ${layer.width}×${layer.height} con ${layer.data.length} casillas y el mapa ${m.width}×${m.height}`,
      );
    } else {
      const unknown = new Set<string>();
      for (let y = 0; y < m.height; y++) {
        const row: Id[] = [];
        for (let x = 0; x < m.width; x++) {
          const gid = (layer.data[y * m.width + x] ?? 0) & GID_MASK;
          const t = gidTerrain.get(gid);
          if (t === undefined || !(t in catalog.terrains)) {
            const what = t ?? `gid ${gid}`;
            if (!unknown.has(what)) {
              unknown.add(what);
              err(
                `${lp}.data.${y * m.width + x}`,
                "TERRENO_DESCONOCIDO",
                `terreno desconocido "${what}" en (${x},${y})`,
              );
            }
            row.push("");
          } else {
            row.push(t);
          }
        }
        terrain.push(row);
      }
    }
  }

  // Zonas de despliegue
  const zones: Record<Side, [number, number][]> = { A: [], B: [] };
  const deployIndex = m.layers.findIndex((l) => l.type === "objectgroup" && l.name === "deploy");
  const deploy = deployIndex >= 0 ? objectLayer.safeParse(m.layers[deployIndex]) : undefined;
  if (deploy?.success) {
    deploy.data.objects.forEach((o, i) => {
      const side = prop(o.properties, "side") ?? o.name;
      if (side !== "A" && side !== "B") {
        err(`layers.${deployIndex}.objects.${i}`, "FORMATO", 'cada zona necesita side = "A" o "B"');
        return;
      }
      for (let y = 0; y < m.height; y++) {
        for (let x = 0; x < m.width; x++) {
          const cx = (x + 0.5) * m.tilewidth;
          const cy = (y + 0.5) * m.tileheight;
          if (cx >= o.x && cx < o.x + o.width && cy >= o.y && cy < o.y + o.height)
            zones[side].push([x, y]);
        }
      }
      if (
        o.x < 0 ||
        o.y < 0 ||
        o.x + o.width > m.width * m.tilewidth ||
        o.y + o.height > m.height * m.tileheight
      ) {
        err(
          `layers.${deployIndex}.objects.${i}`,
          "ZONA_FUERA_DE_MAPA",
          `la zona ${side} se sale del mapa`,
        );
      }
    });
  }
  for (const side of ["A", "B"] as const) {
    if (zones[side].length === 0) {
      err(
        `layers${deployIndex >= 0 ? `.${deployIndex}` : ""}`,
        "SIN_ZONAS",
        `falta la zona de despliegue ${side} (capa de objetos "deploy")`,
      );
    }
    const uniq = new Map(zones[side].map(([x, y]) => [`${x},${y}`, [x, y] as [number, number]]));
    zones[side] = [...uniq.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  const inA = new Set(zones.A.map(([x, y]) => `${x},${y}`));
  const overlap = zones.B.filter(([x, y]) => inA.has(`${x},${y}`));
  if (overlap.length > 0) {
    err(
      `layers.${deployIndex}`,
      "ZONAS_SOLAPADAS",
      `las zonas A y B comparten ${overlap.length} casillas`,
    );
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    map: {
      id: id as string,
      name: typeof name === "string" ? name : (id as string),
      width: m.width,
      height: m.height,
      terrain,
      deployZones: zones,
    },
  };
}

/** Carga un mapa Tiled; lanza TiledMapError (con todos los motivos) si no es válido. */
export function loadTiledMap(
  json: unknown,
  catalog: Catalog,
  options: LoadMapOptions = {},
): GameMap {
  const r = tryLoadTiledMap(json, catalog, options);
  if (!r.ok) throw new TiledMapError(r.errors);
  return r.map;
}
