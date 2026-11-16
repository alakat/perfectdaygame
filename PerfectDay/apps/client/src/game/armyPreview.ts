/**
 * Previsualización del ejército en el cliente (REQ-033, HU-027): coste en puntos y errores de
 * composición. PROVISIONAL: al integrar F3 se sustituye por el módulo puro compartido con el servidor
 * (el servidor decide; el cliente solo previsualiza). Mientras, implementa DEFAULT_ARMY_RULES con:
 *   coste de una unidad = round(baseCost × costMult del rango)   (catalog.ranks)
 *   héroe = rango ≥ heroRankFrom; límite por clase = classId de la unidad.
 * Toda la lógica de composición del cliente está aquí: ningún otro fichero calcula costes ni reglas.
 */
import type { Catalog } from "@perfectday/content";
import type { Army, ArmyErrorCode, ArmyRules } from "@perfectday/protocol";

export interface ArmyError {
  readonly code: ArmyErrorCode;
  readonly message: string;
  /** Posición de la unidad culpable en el ejército, si la hay. */
  readonly index?: number;
}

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
export function unitCost(catalog: Catalog, unitId: string, rank: number): number | null {
  const unit = catalog.units[unitId];
  const r = catalog.ranks.find((x) => x.rank === rank);
  if (!unit || !r) return null;
  return Math.round(unit.baseCost * r.costMult);
}

export function previewArmy(army: Army, rules: ArmyRules, catalog: Catalog): ArmyPreview {
  const errors: ArmyError[] = [];
  const unitCosts: number[] = [];
  const perClass = new Map<string, number>();
  let heroes = 0;
  army.units.forEach((e, index) => {
    const unit = catalog.units[e.unitId];
    if (!unit) {
      errors.push({
        code: "UNIDAD_DESCONOCIDA",
        message: `unidad desconocida: ${e.unitId}`,
        index,
      });
      unitCosts.push(0);
      return;
    }
    const cost = unitCost(catalog, e.unitId, e.rank);
    if (cost === null) {
      errors.push({
        code: "RANGO_INVALIDO",
        message: `rango ${e.rank} inválido para ${unit.name}`,
        index,
      });
      unitCosts.push(0);
      return;
    }
    unitCosts.push(cost);
    if (e.rank >= rules.heroRankFrom) heroes += 1;
    perClass.set(unit.classId, (perClass.get(unit.classId) ?? 0) + 1);
  });
  const cost = unitCosts.reduce((a, b) => a + b, 0);
  const n = army.units.length;
  if (cost > rules.budget)
    errors.push({
      code: "PRESUPUESTO_SUPERADO",
      message: `${cost} puntos superan el presupuesto de ${rules.budget}`,
    });
  if (n > rules.maxUnits)
    errors.push({
      code: "DEMASIADAS_UNIDADES",
      message: `${n} unidades; el máximo es ${rules.maxUnits}`,
    });
  if (n < rules.minUnits)
    errors.push({
      code: "POCAS_UNIDADES",
      message: `${n} unidades; el mínimo es ${rules.minUnits}`,
    });
  if (heroes > rules.maxHeroes)
    errors.push({
      code: "DEMASIADOS_HEROES",
      message: `${heroes} héroes (rango ${rules.heroRankFrom} o más); el máximo es ${rules.maxHeroes}`,
    });
  if (rules.maxPerClass !== null) {
    for (const [classId, count] of perClass) {
      if (count > rules.maxPerClass)
        errors.push({
          code: "DEMASIADAS_DE_UNA_CLASE",
          message: `${count} unidades de la clase ${catalog.classes[classId]?.name ?? classId}; el máximo es ${rules.maxPerClass}`,
        });
    }
  }
  return { unitCosts, cost, budget: rules.budget, heroes, errors, valid: errors.length === 0 };
}

/** Texto en español de un código de error de ejército (para avisos del servidor). */
export const ARMY_ERROR_TEXT: Readonly<Record<ArmyErrorCode, string>> = {
  UNIDAD_DESCONOCIDA: "Unidad desconocida",
  RANGO_INVALIDO: "Rango inválido",
  PRESUPUESTO_SUPERADO: "Presupuesto superado",
  DEMASIADAS_UNIDADES: "Demasiadas unidades",
  POCAS_UNIDADES: "Faltan unidades",
  DEMASIADOS_HEROES: "Demasiados héroes",
  DEMASIADAS_DE_UNA_CLASE: "Demasiadas unidades de una clase",
};
