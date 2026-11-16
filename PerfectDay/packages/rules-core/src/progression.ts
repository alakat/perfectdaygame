/**
 * Progresión por rango con pesos de clase de unidad (DEC-018, BUG-019; ANA-006 §4).
 * Cada punto del rango suma +1 a un atributo elegido con el generador con semilla (DEC-008).
 */
import type { Attr, Attrs, Catalog, Id, Rank } from "@perfectday/content";
import { ATTRS } from "@perfectday/content";
import type { RngState } from "./rng";
import { nextFloat } from "./rng";

export interface RankRoll {
  readonly attrs: Attrs;
  readonly added: Readonly<Partial<Record<Attr, number>>>;
  readonly rolls: readonly number[];
  readonly rng: RngState;
}

export function findRank(catalog: Catalog, rank: number): Rank | undefined {
  return catalog.ranks.find((r) => r.rank === rank);
}

/** Atributo elegido por una tirada r ∈ [0,1) según pesos acumulados en el orden de ATTRS. */
export function pickWeightedAttr(weights: Readonly<Record<Attr, number>>, r: number): Attr {
  // Los pesos deben sumar 1 (lo valida el esquema de contenido); se normaliza por robustez.
  const total = ATTRS.reduce((s, a) => s + weights[a], 0);
  let acc = 0;
  const target = r * total;
  for (const a of ATTRS) {
    acc += weights[a];
    if (target < acc) return a;
  }
  for (let i = ATTRS.length - 1; i >= 0; i--) {
    const a = ATTRS[i];
    if (a !== undefined && weights[a] > 0) return a;
  }
  return "ATQ";
}

/** Reparte los puntos del rango sobre los atributos base de la unidad. */
export function rollRankAttrs(catalog: Catalog, unitId: Id, rank: number, rng: RngState): RankRoll {
  const unit = catalog.units[unitId];
  if (!unit) throw new Error(`unidad inexistente en el catálogo: ${unitId}`);
  const cls = catalog.classes[unit.classId];
  if (!cls) throw new Error(`clase de unidad inexistente: ${unit.classId}`);
  const r = findRank(catalog, rank);
  if (!r) throw new Error(`rango inexistente: ${rank}`);
  const attrs: Record<Attr, number> = { ...unit.baseAttrs };
  const added: Partial<Record<Attr, number>> = {};
  const rolls: number[] = [];
  let g = rng;
  for (let i = 0; i < r.attrPoints; i++) {
    const [v, next] = nextFloat(g);
    g = next;
    rolls.push(v);
    const a = pickWeightedAttr(cls.growthWeights, v);
    attrs[a] += 1;
    added[a] = (added[a] ?? 0) + 1;
  }
  return { attrs, added, rolls, rng: g };
}
