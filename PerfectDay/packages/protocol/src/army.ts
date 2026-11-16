// T3.3 (REQ-024, REQ-033, REQ-034, DEC-003): módulo PURO de ejército y despliegue compartido por servidor y cliente.
// El cliente lo usa para previsualizar (coste, errores, despliegue automático); el servidor, con los mismos datos,
// decide. Sin red, sin estado y determinista.
import type { Catalog, GameMap, Side } from "@perfectday/content";
import type { Army, ArmyErrorCode, ArmyRules } from "./lobby";

export type Cell = readonly [number, number];

export interface ArmyError {
  readonly code: ArmyErrorCode;
  readonly message: string;
  /** Índice de la entrada culpable (si la hay). */
  readonly index?: number;
}

export type ArmyValidation =
  | { readonly ok: true; readonly cost: number }
  | { readonly ok: false; readonly cost: number; readonly errors: readonly ArmyError[] };

/**
 * Coste en puntos de una unidad (REQ-024): coste base × multiplicador del rango, redondeado al entero más cercano
 * (p. ej. arquero 18 × 1,2 = 21,6 → 22). null si la unidad o el rango no existen.
 */
export function unitCost(catalog: Catalog, unitId: string, rank: number): number | null {
  const unit = catalog.units[unitId];
  const r = catalog.ranks.find((x) => x.rank === rank);
  if (!unit || !r) return null;
  return Math.round(unit.baseCost * r.costMult + 1e-9);
}

/** Coste total del ejército (las entradas inválidas no suman). */
export function armyCost(catalog: Catalog, army: Army): number {
  return army.units.reduce((sum, u) => sum + (unitCost(catalog, u.unitId, u.rank) ?? 0), 0);
}

export const isHero = (rank: number, rules: ArmyRules): boolean => rank >= rules.heroRankFrom;

/** Valida la composición contra las reglas de la sala (REQ-033). Devuelve TODOS los errores. */
export function validateArmy(catalog: Catalog, army: Army, rules: ArmyRules): ArmyValidation {
  const errors: ArmyError[] = [];
  const perClass = new Map<string, number>();
  let heroes = 0;
  army.units.forEach((u, index) => {
    const unit = catalog.units[u.unitId];
    if (!unit) {
      errors.push({ code: "UNIDAD_DESCONOCIDA", index, message: `${u.unitId} no existe` });
      return;
    }
    if (!catalog.ranks.some((r) => r.rank === u.rank)) {
      errors.push({ code: "RANGO_INVALIDO", index, message: `rango ${u.rank} no existe` });
      return;
    }
    if (isHero(u.rank, rules)) heroes++;
    perClass.set(unit.classId, (perClass.get(unit.classId) ?? 0) + 1);
  });
  const n = army.units.length;
  if (n > rules.maxUnits) {
    errors.push({
      code: "DEMASIADAS_UNIDADES",
      message: `${n} unidades; máximo ${rules.maxUnits}`,
    });
  }
  if (n < rules.minUnits) {
    errors.push({ code: "POCAS_UNIDADES", message: `${n} unidades; mínimo ${rules.minUnits}` });
  }
  if (heroes > rules.maxHeroes) {
    errors.push({
      code: "DEMASIADOS_HEROES",
      message: `${heroes} héroes (rango ≥ ${rules.heroRankFrom}); máximo ${rules.maxHeroes}`,
    });
  }
  if (rules.maxPerClass !== null) {
    for (const [classId, count] of perClass) {
      if (count > rules.maxPerClass) {
        errors.push({
          code: "DEMASIADAS_DE_UNA_CLASE",
          message: `${count} de ${classId}; máximo ${rules.maxPerClass}`,
        });
      }
    }
  }
  const cost = armyCost(catalog, army);
  if (cost > rules.budget) {
    errors.push({
      code: "PRESUPUESTO_SUPERADO",
      message: `coste ${cost}; presupuesto ${rules.budget}`,
    });
  }
  return errors.length === 0 ? { ok: true, cost } : { ok: false, cost, errors };
}

// ── Despliegue (REQ-034) ─────────────────────────────────────────────────────────────────────────

/** Motivo concreto dentro del código DESPLIEGUE_INVALIDO (F3_ERRORS). */
export type DeploymentErrorReason = "NUMERO" | "FUERA_DE_ZONA" | "NO_TRANSITABLE" | "OCUPADA";

export interface DeploymentError {
  readonly reason: DeploymentErrorReason;
  readonly message: string;
  readonly index?: number;
  readonly cell?: Cell;
}

export type DeploymentValidation =
  { readonly ok: true } | { readonly ok: false; readonly errors: readonly DeploymentError[] };

const key = (c: Cell) => `${c[0]},${c[1]}`;

/** Casillas de la zona propia que se pueden ocupar (transitables), en el orden del mapa (y, luego x). */
export function deployableCells(catalog: Catalog, map: GameMap, side: Side): Cell[] {
  return map.deployZones[side].filter(([x, y]) => {
    const t = map.terrain[y]?.[x];
    return t !== undefined && catalog.terrains[t]?.passable === true;
  });
}

/**
 * Valida una posición por unidad (mismo orden que el ejército): casillas de la zona propia, transitables y libres
 * (sin repetir). `occupied` permite pasar casillas ya ocupadas por otras unidades (no se usa en el MVP: las zonas
 * de los dos bandos no se solapan).
 */
export function validateDeployment(
  catalog: Catalog,
  map: GameMap,
  side: Side,
  unitCount: number,
  positions: readonly Cell[],
  occupied: readonly Cell[] = [],
): DeploymentValidation {
  const errors: DeploymentError[] = [];
  if (positions.length !== unitCount) {
    errors.push({
      reason: "NUMERO",
      message: `${positions.length} posiciones para ${unitCount} unidades`,
    });
  }
  const zone = new Set(map.deployZones[side].map(key));
  const used = new Set(occupied.map(key));
  positions.forEach((cell, index) => {
    const [x, y] = cell;
    const t = map.terrain[y]?.[x];
    if (t === undefined || !zone.has(key(cell))) {
      errors.push({
        reason: "FUERA_DE_ZONA",
        index,
        cell,
        message: `(${x},${y}) fuera de la zona ${side}`,
      });
    } else if (catalog.terrains[t]?.passable !== true) {
      errors.push({ reason: "NO_TRANSITABLE", index, cell, message: `(${x},${y}) es ${t}` });
    } else if (used.has(key(cell))) {
      errors.push({ reason: "OCUPADA", index, cell, message: `(${x},${y}) ya está ocupada` });
    }
    used.add(key(cell));
  });
  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

/**
 * Despliegue automático determinista: primero las casillas de la zona más cercanas al centro del mapa en el eje x
 * (frente de batalla), y en cada columna de la fila central hacia fuera. Lanza si la zona no tiene sitio.
 */
export function autoDeploy(catalog: Catalog, map: GameMap, side: Side, unitCount: number): Cell[] {
  const cells = deployableCells(catalog, map, side);
  if (cells.length < unitCount) {
    throw new Error(`la zona ${side} tiene ${cells.length} casillas para ${unitCount} unidades`);
  }
  const cx = (map.width - 1) / 2;
  const cy = (map.height - 1) / 2;
  return [...cells]
    .sort(
      (p, q) =>
        Math.abs(p[0] - cx) - Math.abs(q[0] - cx) ||
        Math.abs(p[1] - cy) - Math.abs(q[1] - cy) ||
        p[1] - q[1] ||
        p[0] - q[0],
    )
    .slice(0, unitCount);
}

/**
 * Ejército aleatorio VÁLIDO para las reglas (bot de la IA, botón «aleatorio» del cliente). `rand` ∈ [0, 1).
 * Determinista para la misma secuencia de `rand`. Si no encuentra uno al azar, devuelve el más barato posible.
 */
export function randomArmy(catalog: Catalog, rules: ArmyRules, rand: () => number): Army {
  const unitIds = Object.keys(catalog.units).sort();
  const ranks = catalog.ranks.map((r) => r.rank).sort((a, b) => a - b);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length) % xs.length] as T;
  const target = Math.min(rules.maxUnits, Math.max(rules.minUnits, 4));
  for (let attempt = 0; attempt < 50; attempt++) {
    const units: Army["units"] = [];
    for (let guard = 0; guard < 40 && units.length < target; guard++) {
      const candidate = { unitId: pick(unitIds), rank: pick(ranks.slice(0, 4)) };
      const next = { units: [...units, candidate] };
      const v = validateArmy(catalog, next, { ...rules, minUnits: 1 });
      if (v.ok) units.push(candidate);
    }
    const army = { units };
    if (validateArmy(catalog, army, rules).ok) return army;
  }
  // Reserva: las unidades más baratas a rango 1, repartidas entre clases.
  const cheapest = [...unitIds].sort(
    (a, b) => (unitCost(catalog, a, 1) ?? 0) - (unitCost(catalog, b, 1) ?? 0) || a.localeCompare(b),
  );
  const fallback = {
    units: Array.from({ length: rules.minUnits }, (_, k) => ({
      unitId: cheapest[k % cheapest.length] as string,
      rank: 1,
    })),
  };
  return fallback;
}
