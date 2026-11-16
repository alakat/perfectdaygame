/**
 * Selección de acción → resaltados → clic → intención (HU-033). La vista nunca calcula reglas:
 * casillas alcanzables, objetivos y alcances salen de rules-core (mismo núcleo que el servidor).
 */
import type { Catalog } from "@perfectday/content";
import { attackTargets, cellKey, reachableCells, shapeCells } from "@perfectday/rules-core";
import type { Cell, Intent, MatchState, UnitState } from "@perfectday/rules-core";

/** Acción elegida por el jugador para la unidad activa. */
export type Selection =
  | { readonly kind: "ninguna" }
  /** Clic en la unidad activa: mover + objetivos de todas sus armas. */
  | { readonly kind: "unidad" }
  | { readonly kind: "mover" }
  | { readonly kind: "arma"; readonly actionId: string }
  | { readonly kind: "hechizo"; readonly spellId: string };

export const NINGUNA: Selection = { kind: "ninguna" };

export interface Highlights {
  /** Casillas a las que se puede mover. */
  readonly move: readonly Cell[];
  /** Casillas con un objetivo válido (enemigo al alcance o casilla para el hechizo). */
  readonly target: readonly Cell[];
  /** Alcance del arma u hechizo seleccionado (informativo). */
  readonly reach: readonly Cell[];
}

export const EMPTY: Highlights = { move: [], target: [], reach: [] };

export function activeUnit(state: MatchState): UnitState | undefined {
  return state.active ? state.units[state.active.unitId] : undefined;
}

export interface ActionInfo {
  readonly id: string;
  readonly name: string;
  readonly kind: "arma" | "hechizo";
  /** Ataque preparado (se resuelve más tarde en la pila). */
  readonly prepared: boolean;
  readonly pmCost: number;
}

/** Armas y hechizos de la unidad, sin duplicados (el mago repite «Daga»). */
export function unitActions(catalog: Catalog, unit: UnitState): ActionInfo[] {
  const ids = [...new Set(catalog.units[unit.unitId]?.actions ?? [])];
  const out: ActionInfo[] = [];
  for (const id of ids) {
    const w = catalog.weapons[id];
    const s = catalog.spells[id];
    if (w) out.push({ id, name: w.name, kind: "arma", prepared: w.preparationUt > 0, pmCost: 0 });
    else if (s) out.push({ id, name: s.name, kind: "hechizo", prepared: false, pmCost: s.pmCost });
  }
  return out;
}

function weaponIds(catalog: Catalog, unit: UnitState): string[] {
  return unitActions(catalog, unit)
    .filter((a) => a.kind === "arma")
    .map((a) => a.id);
}

function uniq(cells: readonly Cell[]): Cell[] {
  const m = new Map<string, Cell>();
  for (const c of cells) m.set(cellKey(c), c);
  return [...m.values()];
}

/** Resaltados de la selección para la unidad activa (vacío si no hay activación). */
export function highlightsFor(state: MatchState, catalog: Catalog, sel: Selection): Highlights {
  const u = activeUnit(state);
  if (!u || state.status !== "playing" || sel.kind === "ninguna") return EMPTY;
  switch (sel.kind) {
    case "mover":
      return { ...EMPTY, move: reachableCells(state, catalog, u.id) };
    case "unidad":
      return {
        move: reachableCells(state, catalog, u.id),
        target: uniq(weaponIds(catalog, u).flatMap((w) => attackTargets(state, catalog, u.id, w))),
        reach: [],
      };
    case "arma": {
      const w = catalog.weapons[sel.actionId];
      return {
        move: [],
        target: attackTargets(state, catalog, u.id, sel.actionId),
        reach: w ? shapeCells(w.reach, u.pos, state.map) : [],
      };
    }
    case "hechizo": {
      const s = catalog.spells[sel.spellId];
      const reach = s ? shapeCells(s.reach, u.pos, state.map) : [];
      return { move: [], target: reach, reach };
    }
  }
}

const has = (cells: readonly Cell[], c: Cell) => cells.some((d) => d[0] === c[0] && d[1] === c[1]);

/**
 * Intención para un clic en una casilla, o null si la casilla no está resaltada
 * (un clic fuera de lo resaltado no envía nada, TC-167).
 */
export function intentForClick(
  state: MatchState,
  catalog: Catalog,
  sel: Selection,
  cell: Cell,
): Intent | null {
  const u = activeUnit(state);
  if (!u) return null;
  const h = highlightsFor(state, catalog, sel);
  if (has(h.target, cell)) {
    if (sel.kind === "hechizo")
      return { type: "Cast", unitId: u.id, spellId: sel.spellId, target: cell };
    if (sel.kind === "arma")
      return { type: "Attack", unitId: u.id, actionId: sel.actionId, target: cell };
    // Modo «unidad»: la primera arma (primaria antes que secundaria) que alcanza la casilla.
    const w = weaponIds(catalog, u).find((id) =>
      has(attackTargets(state, catalog, u.id, id), cell),
    );
    if (w) return { type: "Attack", unitId: u.id, actionId: w, target: cell };
  }
  if (has(h.move, cell)) return { type: "Move", unitId: u.id, to: cell };
  return null;
}
