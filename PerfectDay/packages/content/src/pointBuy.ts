/**
 * Point-buy: coste mínimo de una unidad a partir de los coeficientes de `rules.pointBuy`
 * (ESP-006 §3.1, ESP-004 §4.4, DEC-016). Una sola implementación compartida por cliente y servidor (DEC-038):
 * el editor muestra el mismo número que valida el servidor (TC-135).
 *
 * costeMínimo = max(1, round(base + Σ attrWeights[a]·attr + Σ valor(acción distinta) + valor(contraataque si no es
 * una acción) + valor(apoyo))). Cada valor de acción y de apoyo tiene suelo 0 (un hechizo inservible, p. ej. con PM
 * desorbitados, no puede abaratar la unidad). Fórmulas de cada valor: ver `weaponValue`, `spellValue`,
 * `supportValue` y DEC-038.
 */
import { z } from "zod";
import {
  ATTRS,
  type Attr,
  type Catalog,
  type DamageFn,
  type Effect,
  type HitFn,
  type PointBuyConfig,
  type Shape,
  type Spell,
  type Support,
  type Unit,
  type Weapon,
} from "./types";

/** Unidad y catálogo RESUELTOS (types.ts); alias con los nombres de ESP-006 §3.1. */
export type ResolvedUnit = Unit;
export type ResolvedCatalog = Catalog;

const amount = z.number().int();

/** Desglose del coste mínimo por partida, para el indicador en vivo del editor (ESP-004 §5). */
export const CostBreakdownSchema = z.strictObject({
  /** `rules.pointBuy.base`. */
  base: amount,
  /** Coste de cada atributo base (peso·valor, redondeado). */
  attrs: z.strictObject(
    Object.fromEntries(ATTRS.map((a) => [a, amount])) as Record<Attr, typeof amount>,
  ),
  /** Valor de cada acción, en el orden de `unit.actions`. */
  actions: z.array(z.strictObject({ id: z.string(), cost: amount })),
  /** Valor del contraataque si no es una de las acciones (si lo es, ya cuenta allí). */
  counterAction: z.strictObject({ id: z.string(), cost: amount }).nullable(),
  /** Valor del apoyo, o null si no tiene. */
  support: z.strictObject({ id: z.string(), cost: amount }).nullable(),
  /** = minUnitCost(unit, catalog). */
  total: amount,
});
export type CostBreakdown = z.infer<typeof CostBreakdownSchema>;

// ── Magnitudes de referencia (DEC-038) ──────────────────────────────────────────────────────────

/**
 * Diferencia de atributos (ataque − defensa) con la que se valora la función de impacto: un atacante algo
 * ventajado, para que `attrCoef` cuente (con diferencia 0 sería gratis).
 */
export const POINT_BUY_REF_ATTR_DIFF = 2;

/** Casillas de una forma alrededor de su origen, excluido el propio origen (0,0). */
export function shapeCellCount(shape: Shape): number {
  let n = 0;
  const r = shape.max;
  for (let dx = -r; dx <= r; dx++) {
    for (let dy = -r; dy <= r; dy++) {
      if (dx === 0 && dy === 0) continue;
      if (shapeHas(shape, dx, dy)) n++;
    }
  }
  return n;
}

/** Misma semántica que `shapeContains` de rules-core (content no depende de rules-core). */
function shapeHas(shape: Shape, dx: number, dy: number): boolean {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  let d: number;
  switch (shape.kind) {
    case "cross":
      if (ax !== 0 && ay !== 0) return false;
      d = ax + ay;
      break;
    case "manhattan":
      d = ax + ay;
      break;
    case "square":
      d = Math.max(ax, ay);
      break;
  }
  if (d < shape.min || d > shape.max) return false;
  return !shape.exclude?.some(([ex, ey]) => Math.abs(ex) === ax && Math.abs(ey) === ay);
}

/**
 * Multiplicador de impacto esperado con r1 ~ U(0,1) y diferencia de atributos de referencia:
 * E[max(min, c + luck·(r1 − 0.5))] con c = base + attrCoef·POINT_BUY_REF_ATTR_DIFF.
 */
export function expectedHit(hit: HitFn): number {
  const c = hit.base + hit.attrCoef * POINT_BUY_REF_ATTR_DIFF;
  const m = hit.min;
  const lo = c - hit.luck / 2;
  const hi = c + hit.luck / 2;
  if (hit.luck === 0 || m <= lo) return Math.max(m, c);
  if (m >= hi) return m;
  const p = (m - lo) / hit.luck; // probabilidad de quedar por debajo del mínimo
  return p * m + (1 - p) * ((m + hi) / 2);
}

/**
 * Potencia de daño esperada: E[multiplicador de crítico/roce] · (sourceCoef + min/2). El suelo `min` se valora
 * porque garantiza daño frente a cualquier defensa.
 */
export function expectedDamage(d: DamageFn): number {
  const crit = 1 - d.critAt;
  const weak = d.weakAt < d.critAt ? d.weakAt : 0;
  const normal = Math.max(0, 1 - crit - weak);
  const mult = crit * d.critMult + weak * d.weakMult + normal;
  return mult * (d.sourceCoef + d.min / 2);
}

function requirePointBuy(catalog: Catalog): PointBuyConfig {
  const pb = catalog.rules.pointBuy;
  if (!pb) throw new Error("el catálogo no define rules.pointBuy (DEC-038)");
  return pb;
}

/** Valor de un arma (sin suelo). */
export function weaponValue(w: Weapon, pb: PointBuyConfig): number {
  const c = pb.weapon;
  return (
    c.base +
    c.strength * w.strength +
    c.reachCell * Math.max(0, shapeCellCount(w.reach) - 1) +
    c.areaCell * (w.area ? shapeCellCount(w.area) : 0) +
    c.hit * expectedHit(w.hit) +
    c.damage * expectedDamage(w.damage) +
    c.preparationUt * w.preparationUt +
    (w.onHitState !== undefined ? c.onHitState : 0)
  );
}

/** Potencia del efecto: fuerza, coeficiente o porcentaje/10, según el tipo. */
function effectPower(e: Effect): number {
  switch (e.kind) {
    case "damage":
      return e.strength;
    case "flatDamage":
    case "heal":
      return e.coef;
    case "percentVitDamage":
      return e.percent / 10;
    default:
      return 0;
  }
}

/** Valor de un hechizo (sin suelo). */
export function spellValue(s: Spell, pb: PointBuyConfig, defaultCastUt: number): number {
  const c = pb.spell;
  const e = s.effect;
  // El daño de un hechizo usa las mismas funciones de impacto y daño que un arma.
  const q = e.kind === "damage" ? expectedHit(e.hit) * expectedDamage(e.damage) : 1;
  const raw =
    c.base +
    q * ((c.effect[e.kind] ?? 0) + c.effectPower * effectPower(e)) +
    c.pm * s.pmCost +
    c.reachCell * Math.max(0, shapeCellCount(s.reach) - 1) +
    c.areaCell * (s.area ? shapeCellCount(s.area) : 0) +
    c.castUt * (s.castUt ?? defaultCastUt);
  return raw * (1 - s.failChance * c.failChance);
}

/** Valor de un apoyo (sin suelo). */
export function supportValue(s: Support, pb: PointBuyConfig): number {
  const c = pb.support;
  return (
    c.base +
    c.influenceCell * shapeCellCount(s.influence) +
    s.modifiers.reduce(
      (acc, m) => acc + c.modifierAdd * (m.add ?? 0) + c.modifierMult * ((m.mult ?? 1) - 1),
      0,
    )
  );
}

/** Valor (con suelo 0) de la acción `id`: arma o hechizo del catálogo; 0 si no existe. */
function actionValue(id: string, catalog: Catalog, pb: PointBuyConfig): number {
  const w = catalog.weapons[id];
  if (w) return Math.max(0, weaponValue(w, pb));
  const s = catalog.spells[id];
  if (s) return Math.max(0, spellValue(s, pb, catalog.rules.costs.cast));
  return 0;
}

/**
 * Reparto de un total entero entre partidas reales (mayor resto): el desglose suma exactamente el total.
 * Determinista: a igualdad de resto, gana la primera partida.
 */
function apportion(raw: readonly number[], total: number): number[] {
  const out = raw.map((v) => Math.floor(v + 1e-9));
  // total = max(1, round(Σraw)) ≥ Σfloor: el resto nunca es negativo.
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v + 1e-9) }))
    .sort((p, q) => q.frac - p.frac || p.i - q.i);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) {
    const i = order[k]?.i ?? 0;
    out[i] = (out[i] ?? 0) + 1;
  }
  return out;
}

/**
 * Desglose del coste mínimo de `unit` con los coeficientes de `catalog.rules.pointBuy` (DEC-038).
 * Las acciones repetidas solo cuentan una vez; el contraataque solo si no es una de las acciones.
 */
export function costBreakdown(unit: ResolvedUnit, catalog: ResolvedCatalog): CostBreakdown {
  const pb = requirePointBuy(catalog);
  const attrRaw = ATTRS.map((a) => pb.attrWeights[a] * unit.baseAttrs[a]);
  const seen = new Set<string>();
  const actionRaw = unit.actions.map((id) => {
    if (seen.has(id)) return 0;
    seen.add(id);
    return actionValue(id, catalog, pb);
  });
  const counter = unit.counterAction;
  const counterRaw =
    counter !== undefined && !seen.has(counter) ? actionValue(counter, catalog, pb) : null;
  const sup = unit.supportId !== undefined ? catalog.supports[unit.supportId] : undefined;
  const supportRaw =
    unit.supportId !== undefined ? (sup ? Math.max(0, supportValue(sup, pb)) : 0) : null;

  const parts = [pb.base, ...attrRaw, ...actionRaw, counterRaw ?? 0, supportRaw ?? 0];
  const sum = parts.reduce((a, b) => a + b, 0);
  const total = Math.max(1, Math.round(sum + 1e-9));
  const ints = apportion(parts, total);
  let k = 0;
  const next = () => ints[k++] ?? 0;
  const base = next();
  const attrs = Object.fromEntries(ATTRS.map((a) => [a, next()])) as Record<Attr, number>;
  const actions = unit.actions.map((id) => ({ id, cost: next() }));
  const counterCost = next();
  const supportCost = next();
  return {
    base,
    attrs,
    actions,
    counterAction:
      counter !== undefined && counterRaw !== null ? { id: counter, cost: counterCost } : null,
    support: unit.supportId !== undefined ? { id: unit.supportId, cost: supportCost } : null,
    total,
  };
}

/** Coste mínimo entero de `unit`: el `baseCost` declarado debe ser ≥ este valor (DEC-016, DEC-038). */
export function minUnitCost(unit: ResolvedUnit, catalog: ResolvedCatalog): number {
  return costBreakdown(unit, catalog).total;
}
