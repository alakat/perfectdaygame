/**
 * Despliegue por zonas en el cliente (HU-028, REQ-034): casillas de la zona propia, colocación por clic,
 * despliegue automático local y estado de previsualización para el tablero. El servidor valida
 * (DESPLIEGUE_INVALIDO); aquí solo se evita enviar lo que seguro sería rechazado.
 */
import { maxPvFor, type Catalog, type GameMap, type Side } from "@perfectday/content";
import {
  cellKey,
  emptyState,
  type Cell,
  type MatchState,
  type UnitState,
} from "@perfectday/rules-core";
import type { Army } from "@perfectday/protocol";

export type Placement = readonly (Cell | null)[];

/** Casillas de la zona del bando por las que se puede desplegar (transitables). */
export function zoneCells(map: GameMap, catalog: Catalog, side: Side): Cell[] {
  return map.deployZones[side].filter(
    ([x, y]) => catalog.terrains[map.terrain[y]?.[x] ?? ""]?.passable === true,
  );
}

/** Motivo por el que una colocación no es válida, o null si lo es. */
export function deploymentProblem(
  map: GameMap,
  catalog: Catalog,
  side: Side,
  placement: Placement,
): string | null {
  const zone = new Set(zoneCells(map, catalog, side).map(cellKey));
  const used = new Set<string>();
  for (const [i, c] of placement.entries()) {
    if (!c) return `falta colocar la unidad ${i + 1}`;
    const k = cellKey(c);
    if (!zone.has(k)) return `(${c[0]},${c[1]}) está fuera de tu zona`;
    if (used.has(k)) return `(${c[0]},${c[1]}) está ocupada`;
    used.add(k);
  }
  return null;
}

/** Coloca/retira con un clic: casilla ocupada → se libera; libre → la siguiente unidad sin colocar. */
export function toggleCell(
  map: GameMap,
  catalog: Catalog,
  side: Side,
  placement: Placement,
  cell: Cell,
): Placement {
  const k = cellKey(cell);
  const at = placement.findIndex((c) => c !== null && cellKey(c) === k);
  if (at >= 0) return placement.map((c, i) => (i === at ? null : c));
  if (!zoneCells(map, catalog, side).some((c) => cellKey(c) === k)) return placement;
  const next = placement.findIndex((c) => c === null);
  if (next < 0) return placement;
  return placement.map((c, i) => (i === next ? cell : c));
}

/** Despliegue automático local: primeras casillas de la zona, de delante (hacia el rival) atrás. */
export function autoPlacement(map: GameMap, catalog: Catalog, side: Side, count: number): Cell[] {
  // Primero la columna más adelantada y, dentro de ella, las filas más cercanas al centro.
  const mid = (map.height - 1) / 2;
  const byFront = zoneCells(map, catalog, side).sort((a, b) => {
    const fa = side === "A" ? -a[0] : a[0];
    const fb = side === "A" ? -b[0] : b[0];
    return fa - fb || Math.abs(a[1] - mid) - Math.abs(b[1] - mid) || a[1] - b[1];
  });
  return byFront.slice(0, count);
}

/** Estado ficticio para que el tablero dibuje mapa y unidades colocadas durante el despliegue. */
export function previewState(
  map: GameMap,
  catalog: Catalog,
  side: Side,
  army: Army,
  placement: Placement,
): MatchState {
  const base = emptyState();
  const units: Record<string, UnitState> = {};
  const order: string[] = [];
  army.units.forEach((e, i) => {
    const pos = placement[i];
    const def = catalog.units[e.unitId];
    if (!pos || !def) return;
    const id = `${side}${i + 1}`;
    units[id] = {
      id,
      side,
      unitId: e.unitId,
      name: def.name,
      rank: e.rank,
      attrs: def.baseAttrs,
      maxPv: maxPvFor(catalog.rules, def.baseAttrs.VIT), // DEC-096
      damage: 0,
      pm: def.baseAttrs.AM * 100,
      pos,
      alive: true,
      states: [],
    };
    order.push(id);
  });
  return { ...base, map, units, unitOrder: order };
}
