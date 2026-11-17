/**
 * Point-buy: coste mínimo de una unidad a partir de los coeficientes de `rules.pointBuy`
 * (ESP-006 §3.1, ESP-004 §4.4, DEC-016). Una sola implementación compartida por cliente y servidor.
 * Contrato del paso 0: la fórmula real la implementa el carril S (DEC-038).
 */
import { z } from "zod";
import { ATTRS, type Attr, type Catalog, type Unit } from "./types";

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

/** Desglose del coste mínimo de `unit` con los coeficientes de `catalog.rules.pointBuy`. */
export function costBreakdown(unit: ResolvedUnit, catalog: ResolvedCatalog): CostBreakdown {
  // TODO carril S (DEC-038): fórmula real con catalog.rules.pointBuy; hoy, valor provisional.
  void catalog;
  const zero = Object.fromEntries(ATTRS.map((a) => [a, 0])) as Record<Attr, number>;
  return {
    base: unit.baseCost,
    attrs: zero,
    actions: unit.actions.map((id) => ({ id, cost: 0 })),
    counterAction: null,
    support: unit.supportId !== undefined ? { id: unit.supportId, cost: 0 } : null,
    total: unit.baseCost,
  };
}

/** Coste mínimo entero de `unit`: el `baseCost` declarado debe ser ≥ este valor (DEC-016). */
export function minUnitCost(unit: ResolvedUnit, catalog: ResolvedCatalog): number {
  // TODO carril S (DEC-038): provisional = unit.baseCost.
  return costBreakdown(unit, catalog).total;
}
