/**
 * Atributos efectivos como capas derivadas: base + estados alterados + apoyos (DEC-007).
 * Nunca se muta el atributo base (BUG-006) y hay suelo en 0 (BUG-004).
 */
import type { Attr, Attrs, Catalog, Modifier, Side, Support } from "@perfectday/content";
import { ATTRS } from "@perfectday/content";
import type { Cell } from "./grid";
import { inShape } from "./grid";
import type { MatchState, UnitState } from "./state";
import { aliveUnits } from "./state";

/** Aplica modificadores: (base + Σadd) · Πmult por atributo, con suelo en 0. DEC-007 */
export function applyModifiers(base: Attrs, mods: readonly Modifier[]): Attrs {
  const out = {} as Record<Attr, number>;
  for (const a of ATTRS) {
    let add = 0;
    let mult = 1;
    for (const m of mods) {
      if (m.attr !== a) continue;
      add += m.add ?? 0;
      mult *= m.mult ?? 1;
    }
    out[a] = Math.max(0, (base[a] + add) * mult);
  }
  return out;
}

export type SupportRole = "attack" | "defense";

export interface AuraContribution {
  readonly providerId: string;
  readonly supportId: string;
  readonly modifiers: readonly Modifier[];
}

/**
 * Apoyos de un bando que cubren una casilla: ofensivos para quien ataca desde ella, defensivos para
 * quien defiende en ella. Se calculan desde las posiciones de las unidades VIVAS: al moverse o
 * morir el portador, el aura desaparece de las casillas antiguas (DEC-007, BUG-013).
 */
export function aurasAt(
  state: MatchState,
  catalog: Catalog,
  cell: Cell,
  side: Side,
  role: SupportRole,
  excludeUnitId?: string,
): AuraContribution[] {
  const order: Support["order"] = role === "attack" ? "offensive" : "defensive";
  const out: AuraContribution[] = [];
  for (const p of aliveUnits(state)) {
    if (p.side !== side || p.id === excludeUnitId) continue;
    const supportId = catalog.units[p.unitId]?.supportId;
    if (!supportId) continue;
    const sup = catalog.supports[supportId];
    if (!sup || sup.order !== order) continue;
    if (inShape(sup.influence, p.pos, cell, state.map)) {
      out.push({ providerId: p.id, supportId, modifiers: sup.modifiers });
    }
  }
  return out;
}

/** Modificadores de los estados alterados activos de la unidad. */
export function stateModifiers(u: UnitState): Modifier[] {
  return u.states.flatMap((s) => s.modifiers);
}

/**
 * Atributos efectivos. Sin rol: base + estados (movimiento, iniciativa). Con rol: además los
 * apoyos aplicables en combate (quien da el apoyo no se apoya a sí mismo).
 */
export function effectiveAttrs(
  state: MatchState,
  catalog: Catalog,
  u: UnitState,
  role?: SupportRole,
): Attrs {
  const mods: Modifier[] = stateModifiers(u);
  if (role) {
    for (const a of aurasAt(state, catalog, u.pos, u.side, role, u.id)) mods.push(...a.modifiers);
  }
  return applyModifiers(u.attrs, mods);
}
