/**
 * Pronóstico de combate y línea de tiempo predictiva (DEC-048, ESP-007 O2-2 y O2-3).
 *
 * El pronóstico NO reimplementa fórmulas: resuelve la misma intención con decide() de rules-core sobre
 * una malla fija de tiradas (generador guionizado, DEC-008) y resume los eventos resultantes. Por
 * construcción recoge todo lo que hace el motor: atributos efectivos, apoyos, estados, áreas, fallo del
 * hechizo, contraataque y cierre de la activación. Es puro y determinista: no toca el estado ni la red.
 */
import type { Catalog } from "@perfectday/content";
import { decide, scriptedRng, unitAt } from "@perfectday/rules-core";
import type { Cell, Intent, MatchState } from "@perfectday/rules-core";
import { unitLabel } from "./combatLog";
import { costBar, type CostAction, type CostBarView } from "./costBar";
import { activeUnit } from "./selection";

/** Acción con objetivo que se puede pronosticar. */
export type ForecastAction =
  | { readonly kind: "arma"; readonly actionId: string }
  | { readonly kind: "hechizo"; readonly spellId: string };

/** Puesto previsto de la unidad activa en la pila de activación tras pagar un coste en UT. */
export interface TimelineForecast {
  readonly unitId: string;
  /** UT de su próxima activación. */
  readonly nextUt: number;
  /** Índice (base 0) que ocuparía su suceso en la pila de activación completa. */
  readonly index: number;
  /** Puesto (base 1) entre las activaciones pendientes, contando la suya. */
  readonly place: number;
  /** Activaciones pendientes, contando la suya. */
  readonly of: number;
}

export interface ForecastTarget {
  readonly unitId: string;
  readonly label: string;
  /** PV actuales y máximos del destinatario. */
  readonly pv: number;
  readonly maxPv: number;
  /** El efecto cura en vez de dañar (los importes son PV recuperados). */
  readonly heal: boolean;
  /** Probabilidad de que el efecto le cambie los PV (acierto). */
  readonly hitChance: number;
  readonly critChance: number;
  /** Importe medio, mínimo y máximo en PV (el máximo incluye el crítico). */
  readonly expected: number;
  readonly min: number;
  readonly max: number;
  /** PV que le quedarían: media, peor y mejor caso para el destinatario. */
  readonly pvAfter: number;
  readonly pvAfterMin: number;
  readonly pvAfterMax: number;
  /** Probabilidad de que muera con esta acción. */
  readonly killChance: number;
  /** Estados alterados que recibiría y con qué probabilidad. */
  readonly states: readonly { readonly name: string; readonly chance: number }[];
}

export interface CounterForecast {
  readonly defenderId: string;
  readonly weaponName: string;
  /** Probabilidad de que haya contraataque (el defensor sobrevive y alcanza al atacante). */
  readonly chance: number;
  /** Daño medio que recibirá el atacante, contando los casos sin contraataque. */
  readonly expected: number;
  /** Daño mínimo y máximo cuando hay contraataque. */
  readonly min: number;
  readonly max: number;
  /** PV medios que le quedarían al atacante y probabilidad de que muera. */
  readonly attackerPvAfter: number;
  readonly attackerKillChance: number;
}

export interface Forecast {
  readonly kind: "arma" | "hechizo";
  readonly actionName: string;
  readonly attackerId: string;
  readonly cell: Cell;
  /** Destinatarios, con la unidad de la casilla objetivo en primer lugar. */
  readonly targets: readonly ForecastTarget[];
  readonly counter: CounterForecast | null;
  /** Probabilidad de que el hechizo falle (0 para las armas). */
  readonly failChance: number;
  /** Ataque preparado: no hace daño ahora, se resolverá en la UT indicada. */
  readonly preparedUt: number | null;
  readonly timeline: TimelineForecast | null;
  /** Resoluciones del motor promediadas. */
  readonly samples: number;
}

/** Lado de la malla de tiradas: 20 × 20 = 400 resoluciones (exacta para umbrales múltiplos de 0,05). */
export const FORECAST_GRID = 20;

/** Multiplicadores coprimos con 400: cada par de tiradas recorre la malla completa en otro orden. */
const STRIDES = [1, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];

/**
 * Tiradas de la resolución i: una malla estratificada n×n por cada golpe (r1 impacto, r2 crítico/roce).
 * Los hechizos consumen antes una tirada suelta (fallo del hechizo).
 */
export function forecastRolls(i: number, n: number, leadingSingles: number, pairs: number) {
  const total = n * n;
  const out: number[] = [];
  for (let k = 0; k < leadingSingles; k++) out.push((((i * 3 + k) % total) + 0.5) / total);
  for (let p = 0; p < pairs; p++) {
    const idx = (i * (STRIDES[p % STRIDES.length] ?? 1) + p * 7) % total;
    out.push(((idx % n) + 0.5) / n, (Math.floor(idx / n) + 0.5) / n);
  }
  return out;
}

/**
 * Puesto que ocupará la unidad en la pila de activación si su próxima activación es en `nextUt`.
 * El suceso nuevo entra con la secuencia más alta: detrás de los sucesos normales de esa misma UT y
 * delante de los fines de estado (orden total de DEC-006).
 */
export function timelineForecast(
  state: MatchState,
  unitId: string,
  nextUt: number,
): TimelineForecast {
  const others = state.stack.filter((a) => !(a.kind === "activation" && a.unitId === unitId));
  const before = others.filter((a) => a.ut < nextUt || (a.ut === nextUt && a.prio <= 0));
  const isAct = (a: { kind: string }) => a.kind === "activation";
  return {
    unitId,
    nextUt,
    index: before.length,
    place: before.filter(isAct).length + 1,
    of: others.filter(isAct).length + 1,
  };
}

/** Línea de tiempo predictiva de la acción previsualizada en la barra de coste; null sin previsión. */
export function timelineFromCost(
  state: MatchState,
  view: CostBarView | null,
): TimelineForecast | null {
  if (!view || view.preview === null) return null;
  return timelineForecast(state, view.unitId, view.startedAt + view.spent + view.preview);
}

/** Línea de tiempo predictiva de una acción de la unidad activa. */
export function timelineForAction(
  state: MatchState,
  catalog: Catalog,
  action: CostAction | null,
): TimelineForecast | null {
  return timelineFromCost(state, costBar(state, catalog, action));
}

export function timelinePhrase(t: TimelineForecast): string {
  return `actuarás de nuevo en UT ${t.nextUt} (puesto ${t.place} de ${t.of})`;
}

const LO = 0;
const HI = 1 - 1e-9;

interface Sample {
  readonly delta: Map<string, number>;
  readonly crit: Set<string>;
  readonly dead: Set<string>;
  readonly states: Map<string, string[]>;
  readonly counterDamage: number | null;
}

/**
 * Pronóstico de atacar o lanzar un hechizo sobre `cell` con la unidad activa. Devuelve null si no hay
 * activación o si el motor rechazaría la intención (objetivo no válido, PM insuficientes…).
 */
export function combatForecast(
  state: MatchState,
  catalog: Catalog,
  action: ForecastAction,
  cell: Cell,
  n = FORECAST_GRID,
): Forecast | null {
  const u = activeUnit(state);
  if (!u || state.status !== "playing") return null;
  const intent: Intent =
    action.kind === "arma"
      ? { type: "Attack", unitId: u.id, actionId: action.actionId, target: cell }
      : { type: "Cast", unitId: u.id, spellId: action.spellId, target: cell };
  const name =
    action.kind === "arma"
      ? catalog.weapons[action.actionId]?.name
      : catalog.spells[action.spellId]?.name;
  if (name === undefined) return null;

  const pairs = state.unitOrder.length + 2;
  const singles = action.kind === "hechizo" ? 1 : 0;
  const total = n * n;
  const samples: Sample[] = [];
  const order: string[] = [];
  const note = (id: string) => {
    if (!order.includes(id)) order.push(id);
  };
  let counterFrom: { defenderId: string; actionId: string } | null = null;
  let fails = 0;
  let preparedUt: number | null = null;

  const run = (rolls: readonly number[], counted: boolean): Sample | null => {
    const r = decide({ ...state, rng: scriptedRng(rolls) }, intent, catalog);
    if (!r.ok) return null;
    const delta = new Map<string, number>();
    const crit = new Set<string>();
    const dead = new Set<string>();
    const states = new Map<string, string[]>();
    let counterDamage: number | null = null;
    for (const e of r.events) {
      switch (e.type) {
        case "AttackResolved":
          note(e.defenderId);
          delta.set(e.defenderId, (delta.get(e.defenderId) ?? 0) + e.damage);
          if (e.crit) crit.add(e.defenderId);
          break;
        case "SpellEffectResolved":
          note(e.targetId);
          delta.set(e.targetId, (delta.get(e.targetId) ?? 0) + e.damageDelta);
          if (e.crit) crit.add(e.targetId);
          break;
        case "CounterAttackResolved":
          counterDamage = e.damage;
          if (counted) counterFrom = { defenderId: e.attackerId, actionId: e.actionId };
          break;
        case "StateApplied":
          note(e.targetId);
          states.set(e.targetId, [...(states.get(e.targetId) ?? []), e.stateId]);
          break;
        case "SpellFailed":
          if (counted) fails += 1;
          break;
        case "PreparedAttackQueued":
          note(e.defenderId);
          preparedUt = e.ut;
          break;
        case "UnitDied":
          dead.add(e.unitId);
          break;
        default:
          break;
      }
    }
    return { delta, crit, dead, states, counterDamage };
  };
  for (let i = 0; i < total; i++) {
    const sample = run(forecastRolls(i, n, singles, pairs), true);
    if (!sample) return null;
    samples.push(sample);
  }
  // Extremos del rango: las tiradas límite (0 y casi 1) no caen en la malla de puntos medios. Solo
  // amplían mínimos y máximos; no cuentan para medias ni probabilidades.
  const extremes: Sample[] = [];
  for (const [r1, r2] of [
    [LO, LO],
    [LO, HI],
    [HI, LO],
    [HI, HI],
  ] as const) {
    const rolls = [...Array<number>(singles).fill(HI)];
    for (let k = 0; k < pairs; k++) rolls.push(r1, r2);
    const sample = run(rolls, false);
    if (sample) extremes.push(sample);
  }

  const main = unitAt(state, cell)?.id;
  const ids = [...order].sort((a, b) => Number(b === main) - Number(a === main));
  const targets: ForecastTarget[] = [];
  for (const id of ids) {
    const t = state.units[id];
    if (!t) continue;
    const pv = t.maxPv - t.damage;
    let hits = 0;
    let crits = 0;
    let kills = 0;
    let sum = 0;
    let pvSum = 0;
    let heal = false;
    let min = Infinity;
    let max = -Infinity;
    let pvMin = Infinity;
    let pvMax = -Infinity;
    const stateCount = new Map<string, number>();
    for (const s of samples) {
      const d = s.delta.get(id) ?? 0;
      const amount = Math.abs(d);
      const after = Math.min(t.maxPv, Math.max(0, pv - d));
      if (d < 0) heal = true;
      if (d !== 0) hits += 1;
      if (s.crit.has(id)) crits += 1;
      if (s.dead.has(id)) kills += 1;
      sum += amount;
      pvSum += after;
      min = Math.min(min, amount);
      max = Math.max(max, amount);
      pvMin = Math.min(pvMin, after);
      pvMax = Math.max(pvMax, after);
      for (const st of s.states.get(id) ?? []) stateCount.set(st, (stateCount.get(st) ?? 0) + 1);
    }
    for (const s of extremes) {
      const d = s.delta.get(id);
      if (d === undefined) continue;
      const after = Math.min(t.maxPv, Math.max(0, pv - d));
      min = Math.min(min, Math.abs(d));
      max = Math.max(max, Math.abs(d));
      pvMin = Math.min(pvMin, after);
      pvMax = Math.max(pvMax, after);
    }
    targets.push({
      unitId: id,
      label: unitLabel(state, id),
      pv,
      maxPv: t.maxPv,
      heal,
      hitChance: hits / total,
      critChance: crits / total,
      expected: sum / total,
      min,
      max,
      pvAfter: pvSum / total,
      pvAfterMin: pvMin,
      pvAfterMax: pvMax,
      killChance: kills / total,
      states: [...stateCount].map(([stateId, c]) => ({
        name: catalog.states[stateId]?.name ?? stateId,
        chance: c / total,
      })),
    });
  }

  const attackerPv = u.maxPv - u.damage;
  const counters = samples.flatMap((s) => (s.counterDamage === null ? [] : [s.counterDamage]));
  const counterSum = counters.reduce((x, y) => x + y, 0);
  const counterRange = [
    ...counters,
    ...extremes.flatMap((s) => (s.counterDamage === null ? [] : [s.counterDamage])),
  ];
  const cf = counterFrom as { defenderId: string; actionId: string } | null;
  return {
    kind: action.kind,
    actionName: name,
    attackerId: u.id,
    cell,
    targets,
    counter: cf
      ? {
          defenderId: cf.defenderId,
          weaponName: catalog.weapons[cf.actionId]?.name ?? cf.actionId,
          chance: counters.length / total,
          expected: counterSum / total,
          min: Math.min(...counterRange),
          max: Math.max(...counterRange),
          attackerPvAfter:
            samples.reduce((x, s) => x + Math.max(0, attackerPv - (s.counterDamage ?? 0)), 0) /
            total,
          attackerKillChance: samples.filter((s) => s.dead.has(u.id)).length / total,
        }
      : null,
    failChance: fails / total,
    preparedUt,
    timeline: timelineForAction(state, catalog, action),
    samples: total,
  };
}
