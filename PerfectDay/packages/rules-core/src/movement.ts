/**
 * Movimiento: 4 vecinos, coste de paso por terreno en datos, casillas ocupadas bloquean
 * (no se atraviesan ni se ocupan), coste en UT fijo (DEC-015). Sin bloqueo por LdV (DEC-014).
 */
import type { Catalog, Terrain } from "@perfectday/content";
import { effectiveAttrs } from "./attrs";
import type { Cell } from "./grid";
import { cellKey, inBounds, NEIGHBOURS } from "./grid";
import type { MatchState, UnitState } from "./state";
import { unitAt } from "./state";

export function terrainAt(state: MatchState, catalog: Catalog, c: Cell): Terrain | undefined {
  const id = state.map.terrain[c[1]]?.[c[0]];
  return id === undefined ? undefined : catalog.terrains[id];
}

/** ¿Se puede entrar en la casilla? Debe existir, ser transitable y estar libre. */
export function enterable(state: MatchState, catalog: Catalog, c: Cell, moverId: string): boolean {
  if (!inBounds(state.map, c)) return false;
  const t = terrainAt(state, catalog, c);
  if (!t?.passable) return false;
  const occ = unitAt(state, c);
  return !occ || occ.id === moverId;
}

export interface ReachNode {
  readonly cell: Cell;
  readonly cost: number;
  readonly path: readonly Cell[];
}

/**
 * Casillas alcanzables con coste acumulado ≤ MOV efectivo (Dijkstra determinista).
 * Excluye la casilla de origen. Devuelve también la ruta.
 */
export function movementReach(state: MatchState, catalog: Catalog, unit: UnitState): ReachNode[] {
  const mov = effectiveAttrs(state, catalog, unit).MOV;
  const best = new Map<string, ReachNode>();
  const start: ReachNode = { cell: unit.pos, cost: 0, path: [unit.pos] };
  best.set(cellKey(unit.pos), start);
  const open: ReachNode[] = [start];
  const done = new Set<string>();
  while (open.length > 0) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) {
      const o = open[i];
      const b = open[bi];
      if (o && b && o.cost < b.cost) bi = i;
    }
    const cur = open.splice(bi, 1)[0];
    if (!cur) break;
    const k = cellKey(cur.cell);
    if (done.has(k)) continue;
    done.add(k);
    for (const [dx, dy] of NEIGHBOURS) {
      const n: Cell = [cur.cell[0] + dx, cur.cell[1] + dy];
      if (!enterable(state, catalog, n, unit.id)) continue;
      const t = terrainAt(state, catalog, n);
      if (!t) continue;
      const cost = cur.cost + t.moveCost;
      if (cost > mov) continue;
      const nk = cellKey(n);
      const prev = best.get(nk);
      if (prev && prev.cost <= cost) continue;
      const node: ReachNode = { cell: n, cost, path: [...cur.path, n] };
      best.set(nk, node);
      open.push(node);
    }
  }
  best.delete(cellKey(unit.pos));
  return [...best.values()];
}

/** Destinos de un paso gratuito de «¡A por ellos!»: las 4 casillas ortogonales adyacentes. */
export function chargeStepCells(state: MatchState, catalog: Catalog, unit: UnitState): Cell[] {
  return NEIGHBOURS.map(([dx, dy]): Cell => [unit.pos[0] + dx, unit.pos[1] + dy]).filter((c) =>
    enterable(state, catalog, c, unit.id),
  );
}

/** Casillas a las que la unidad activa puede moverse ahora (movimiento normal ∪ pasos de carga). */
export function reachableCells(state: MatchState, catalog: Catalog, unitId: string): Cell[] {
  const a = state.active;
  const u = state.units[unitId];
  if (!a || a.unitId !== unitId || !u?.alive) return [];
  const seen = new Map<string, Cell>();
  if (!a.moved) for (const n of movementReach(state, catalog, u)) seen.set(cellKey(n.cell), n.cell);
  if (a.chargeSteps > 0)
    for (const c of chargeStepCells(state, catalog, u)) seen.set(cellKey(c), c);
  return [...seen.values()];
}
