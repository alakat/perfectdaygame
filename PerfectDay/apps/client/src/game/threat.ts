/**
 * Zona de peligro (DEC-042): casillas que las unidades enemigas pueden atacar con sus armas y
 * hechizos de daño. Función pura: alcances y movimiento salen de rules-core (shapeCells,
 * movementReach), el mismo núcleo que valida los ataques en el servidor; aquí no se duplica regla alguna.
 */
import type { Catalog, Effect, Shape, Side } from "@perfectday/content";
import { cellKey, movementReach, shapeCells } from "@perfectday/rules-core";
import type { Cell, MatchState, UnitState } from "@perfectday/rules-core";

export interface ThreatZone {
  /** Casillas atacables por algún enemigo desde su posición actual («alcance ahora»). */
  readonly now: readonly Cell[];
  /** Casillas atacables solo si el enemigo se mueve antes («alcance tras mover»); sin las de `now`. */
  readonly afterMove: readonly Cell[];
}

export const SIN_PELIGRO: ThreatZone = { now: [], afterMove: [] };

/** ¿El efecto quita PV al objetivo? (directamente o con un estado de daño periódico, como el veneno). */
export function isHarmful(catalog: Catalog, effect: Effect): boolean {
  switch (effect.kind) {
    case "damage":
      return true;
    case "flatDamage":
    case "percentVitDamage":
    case "death":
      return effect.target === "target";
    case "applyState": {
      if (effect.target !== "target") return false;
      const tick = catalog.states[effect.stateId]?.tick?.effect;
      return !!tick && tick.kind !== "applyState" && isHarmful(catalog, tick);
    }
    default:
      return false;
  }
}

interface ThreatShape {
  readonly reach: Shape;
  readonly area: Shape | undefined;
}

/** Alcances (y áreas) de las armas y hechizos de daño de la unidad, sin acciones repetidas. */
export function threatShapes(catalog: Catalog, unit: UnitState): ThreatShape[] {
  const out: ThreatShape[] = [];
  for (const id of new Set(catalog.units[unit.unitId]?.actions ?? [])) {
    const w = catalog.weapons[id];
    const s = catalog.spells[id];
    if (w) out.push({ reach: w.reach, area: w.area });
    else if (s && isHarmful(catalog, s.effect)) out.push({ reach: s.reach, area: s.area });
  }
  return out;
}

function addCells(
  into: Map<string, Cell>,
  shapes: readonly ThreatShape[],
  from: Cell,
  state: MatchState,
): void {
  for (const sh of shapes) {
    for (const c of shapeCells(sh.reach, from, state.map)) {
      into.set(cellKey(c), c);
      // Con área, el golpe alcanza también las casillas alrededor del objetivo elegido.
      if (sh.area) for (const a of shapeCells(sh.area, c, state.map)) into.set(cellKey(a), a);
    }
  }
}

const byRow = (a: Cell, b: Cell) => a[1] - b[1] || a[0] - b[0];

/**
 * Zona de peligro de los bandos enemigos indicados. `now` cuenta el alcance desde la posición actual;
 * `afterMove`, lo que se añade si cada enemigo se mueve primero a cualquier casilla a su alcance.
 */
export function threatZone(
  state: MatchState,
  catalog: Catalog,
  enemySides: readonly Side[],
): ThreatZone {
  if (state.status !== "playing") return SIN_PELIGRO;
  const now = new Map<string, Cell>();
  const later = new Map<string, Cell>();
  for (const id of state.unitOrder) {
    const u = state.units[id];
    if (!u?.alive || !enemySides.includes(u.side)) continue;
    const shapes = threatShapes(catalog, u);
    if (shapes.length === 0) continue;
    addCells(now, shapes, u.pos, state);
    for (const n of movementReach(state, catalog, u)) addCells(later, shapes, n.cell, state);
  }
  for (const k of now.keys()) later.delete(k);
  return { now: [...now.values()].sort(byRow), afterMove: [...later.values()].sort(byRow) };
}

/** Bandos enemigos de quien mira: los que no controla; en hot-seat, el contrario al de la unidad activa. */
export function enemySidesFor(state: MatchState, controlled: readonly Side[]): Side[] {
  const all: readonly Side[] = ["A", "B"];
  const rivals = all.filter((s) => !controlled.includes(s));
  if (rivals.length > 0) return rivals;
  const active = state.active ? state.units[state.active.unitId]?.side : undefined;
  return all.filter((s) => s !== (active ?? "A"));
}
