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

/** Origen de una capa de modificadores de una unidad: un estado alterado suyo o el apoyo de una aliada. DEC-095 */
export type AttrLayerSource =
  | { readonly kind: "state"; readonly stateId: string; readonly instanceId: string }
  | { readonly kind: "support"; readonly supportId: string; readonly providerId: string };

export interface AttrLayer {
  readonly source: AttrLayerSource;
  readonly modifiers: readonly Modifier[];
}

/**
 * Capas de modificadores que se aplican sobre los atributos base de la unidad, en el orden en que las usa
 * effectiveAttrs(): primero sus estados alterados y, con rol, los apoyos que la cubren. Es la ÚNICA lista de la que
 * salen tanto los atributos efectivos como el desglose de la previsión, de modo que no pueden divergir. DEC-095
 */
export function attrLayers(
  state: MatchState,
  catalog: Catalog,
  u: UnitState,
  role?: SupportRole,
): AttrLayer[] {
  const out: AttrLayer[] = u.states.map((s) => ({
    source: { kind: "state", stateId: s.stateId, instanceId: s.instanceId },
    modifiers: s.modifiers,
  }));
  if (role) {
    for (const a of aurasAt(state, catalog, u.pos, u.side, role, u.id)) {
      out.push({
        source: { kind: "support", supportId: a.supportId, providerId: a.providerId },
        modifiers: a.modifiers,
      });
    }
  }
  return out;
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
  const mods = attrLayers(state, catalog, u, role).flatMap((l) => l.modifiers);
  return applyModifiers(u.attrs, mods);
}

/**
 * Ajuste ya sumado en los atributos base de una unidad (UnitState.attrs) del que se quiere conservar el origen:
 * puntos de rango, reliquias, aflicciones, luz… Lo aporta quien crea la partida (La Senda); el núcleo solo lo
 * muestra en el desglose, nunca lo vuelve a aplicar. DEC-095
 */
export interface AttrSource {
  readonly attr: Attr;
  readonly delta: number;
  /** Causa legible por máquina: "rango", "reliquia", "afliccion", "afinidad", "modificador", "cicatriz"… */
  readonly causa: string;
  /** Id del elemento que lo causa (reliquia, aflicción…) o null. */
  readonly origen: string | null;
  /** Nombre para el jugador. */
  readonly nombre: string;
}

/** Parte de un atributo efectivo con su origen. La suma de `delta` es el atributo efectivo. DEC-095 */
export interface AttrPart {
  readonly kind: "base" | "source" | "state" | "support";
  readonly delta: number;
  readonly source: AttrSource | AttrLayerSource | null;
}

/**
 * Desglose por origen de un atributo efectivo: base, ajustes con origen ya sumados en la base (`sources`) y cada
 * capa (estado o apoyo). Cada capa se mide aplicándola con applyModifiers() sobre las anteriores, así que la suma
 * de las partes es exactamente el atributo efectivo, también con multiplicadores y con el suelo en 0. DEC-095
 */
export function explainAttr(
  base: Attrs,
  layers: readonly AttrLayer[],
  attr: Attr,
  sources: readonly AttrSource[] = [],
): AttrPart[] {
  const own = sources.filter((s) => s.attr === attr && s.delta !== 0);
  const out: AttrPart[] = [
    { kind: "base", delta: base[attr] - own.reduce((t, s) => t + s.delta, 0), source: null },
    ...own.map((s): AttrPart => ({ kind: "source", delta: s.delta, source: s })),
  ];
  const mods: Modifier[] = [];
  let prev = applyModifiers(base, mods)[attr];
  // El suelo en 0 de la base (sin capas) se anota contra la base.
  if (prev !== base[attr] && out[0])
    out[0] = { ...out[0], delta: out[0].delta + prev - base[attr] };
  for (const l of layers) {
    mods.push(...l.modifiers);
    const next = applyModifiers(base, mods)[attr];
    if (next !== prev) out.push({ kind: l.source.kind, delta: next - prev, source: l.source });
    prev = next;
  }
  return out;
}
