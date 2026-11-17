/**
 * Ficha del editor (ESP-004 §5, REQ-063): la MISMA ficha de unidad de la partida (UnitSheetPanel),
 * alimentada con un estado de partida de una sola unidad creado con rules-core (initMatch) a partir
 * del borrador: atributos base de rango 1, acciones (incluidas las armas nuevas) y apoyo.
 */
import { validateUnitBundle, withBundle, type Catalog, type GameMap } from "@perfectday/content";
import { initMatch, type Cell, type MatchState } from "@perfectday/rules-core";

export interface SheetPreview {
  readonly state: MatchState;
  readonly catalog: Catalog;
  readonly unitId: string;
}

/** Primera casilla transitable del mapa. */
function firstPassable(map: GameMap, catalog: Catalog): Cell | null {
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const t = map.terrain[y]?.[x];
      if (t !== undefined && catalog.terrains[t]?.passable) return [x, y];
    }
  return null;
}

/** Estado de previsualización de la ficha, o null si el borrador aún no es válido. */
export function sheetPreview(catalog: Catalog, map: GameMap, bundle: unknown): SheetPreview | null {
  const r = validateUnitBundle(bundle, catalog);
  if (!r.ok) return null;
  const full = withBundle(catalog, r.resolved);
  const pos = firstPassable(map, full);
  if (!pos) return null;
  try {
    const { state } = initMatch(
      full,
      map,
      [
        {
          side: "A",
          units: [{ unitId: r.resolved.unit.id, rank: 1, pos, attrs: r.resolved.unit.baseAttrs }],
        },
      ],
      1,
    );
    return { state, catalog: full, unitId: "A1" };
  } catch {
    return null;
  }
}
