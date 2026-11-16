/**
 * Previsualización del ejército en el cliente (REQ-033, HU-027). Usa el MISMO módulo puro que el servidor
 * (packages/protocol/src/army.ts, T3.3): el cliente previsualiza y el servidor decide con idéntico cálculo.
 */
import type { Catalog } from "@perfectday/content";
import {
  isHero,
  unitCost as sharedUnitCost,
  validateArmy,
  type Army,
  type ArmyError,
  type ArmyErrorCode,
  type ArmyRules,
} from "@perfectday/protocol";

export type { ArmyError };

export interface ArmyPreview {
  /** Coste de cada entrada (0 si la unidad o el rango no existen). */
  readonly unitCosts: readonly number[];
  readonly cost: number;
  readonly budget: number;
  readonly heroes: number;
  readonly errors: readonly ArmyError[];
  readonly valid: boolean;
}

/** Coste en puntos de una unidad a un rango, o null si la unidad o el rango no existen. */
export const unitCost = (catalog: Catalog, unitId: string, rank: number): number | null =>
  sharedUnitCost(catalog, unitId, rank);

export function previewArmy(army: Army, rules: ArmyRules, catalog: Catalog): ArmyPreview {
  const v = validateArmy(catalog, army, rules);
  const unitCosts = army.units.map((e) => sharedUnitCost(catalog, e.unitId, e.rank) ?? 0);
  const heroes = army.units.filter((e) => catalog.units[e.unitId] && isHero(e.rank, rules)).length;
  const errors = v.ok ? [] : v.errors;
  return { unitCosts, cost: v.cost, budget: rules.budget, heroes, errors, valid: v.ok };
}

export const ARMY_ERROR_TEXT: Readonly<Record<ArmyErrorCode, string>> = {
  UNIDAD_DESCONOCIDA: "Unidad desconocida",
  RANGO_INVALIDO: "Rango inválido",
  PRESUPUESTO_SUPERADO: "Presupuesto superado",
  DEMASIADAS_UNIDADES: "Demasiadas unidades",
  POCAS_UNIDADES: "Faltan unidades",
  DEMASIADOS_HEROES: "Demasiados héroes",
  DEMASIADAS_DE_UNA_CLASE: "Demasiadas unidades de una clase",
};
