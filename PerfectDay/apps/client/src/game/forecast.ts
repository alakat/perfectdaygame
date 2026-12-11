/**
 * Pronóstico de combate y línea de tiempo predictiva (DEC-048, ESP-007 O2-2 y O2-3).
 *
 * DEC-095: el cálculo vive en el núcleo. `combatForecast` es un adaptador fino de `previewStrike` de rules-core
 * (que resuelve la intención real con decide() sobre una malla determinista de tiradas) y solo traduce su
 * resultado a la forma que ya usa la interfaz. Aquí no hay fórmulas ni se resuelve el motor.
 */
import type { Catalog } from "@perfectday/content";
import { previewStrike, unitAt } from "@perfectday/rules-core";
import type {
  Cell,
  MatchState,
  PreviewSources,
  PrevisionGolpe,
  StrikePreviewOk,
} from "@perfectday/rules-core";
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
  /**
   * D-6, D-8 (DEC-095): la previsión del núcleo tal cual, con su desglose (mínimo, máximo, banda típica, letalidad,
   * contraataque y, en un ataque preparado, el impacto diferido). La barra de vida y el bocadillo salen de aquí.
   */
  readonly prevision: StrikePreviewOk;
}

/** Lado de la malla de tiradas: 20 × 20 = 400 resoluciones (exacta para umbrales múltiplos de 0,05). */
export const FORECAST_GRID = 20;

/** Multiplicadores coprimos con 400: cada par de tiradas recorre la malla completa en otro orden. */
const STRIDES = [1, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];

/**
 * Tiradas de la resolución i: una malla estratificada n×n por cada golpe (r1 impacto, r2 crítico/roce).
 * Los hechizos consumen antes una tirada suelta (fallo del hechizo).
 * DEC-095: se conserva por compatibilidad; el pronóstico ya no la usa (la malla la recorre previewStrike).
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

/** Rama de un destinatario: lo que le pasa con probabilidad `p` (éxito o fallo del hechizo). */
type Rama = PrevisionGolpe;

/** Mezcla las ramas de una unidad (éxito y fallo) en las cifras sin condicionar que pinta el panel. DEC-095 */
function mezclar(state: MatchState, unitId: string, ramas: readonly Rama[]): ForecastTarget | null {
  const t = state.units[unitId];
  if (!t) return null;
  const pv = t.maxPv - t.damage;
  const total = ramas.reduce((s, r) => s + r.probabilidad, 0);
  // Lo que falta hasta 1 es «no le pasa nada» (p. ej. el hechizo falla sin efecto sobre él).
  const nada = Math.max(0, 1 - total);
  const hayNada = nada > 1e-9;
  const suma = (f: (r: Rama) => number) => ramas.reduce((s, r) => s + r.probabilidad * f(r), 0);
  const estados = new Map<string, { name: string; chance: number }>();
  for (const r of ramas) {
    for (const e of r.estados) {
      const prev = estados.get(e.stateId);
      const chance = (prev?.chance ?? 0) + r.probabilidad * e.probabilidad;
      estados.set(e.stateId, { name: e.nombre, chance });
    }
  }
  return {
    unitId,
    label: unitLabel(state, unitId),
    pv,
    maxPv: t.maxPv,
    heal: ramas.some((r) => r.cura),
    hitChance: suma((r) => r.acierto),
    critChance: suma((r) => r.critico),
    expected: suma((r) => r.tipico.esperado),
    min: Math.min(...ramas.map((r) => r.min), ...(hayNada ? [0] : [])),
    max: Math.max(...ramas.map((r) => r.max), ...(hayNada ? [0] : [])),
    pvAfter: suma((r) => r.pvRestantes.tipico.esperado) + nada * pv,
    pvAfterMin: Math.min(...ramas.map((r) => r.pvRestantes.min), ...(hayNada ? [pv] : [])),
    pvAfterMax: Math.max(...ramas.map((r) => r.pvRestantes.max), ...(hayNada ? [pv] : [])),
    killChance: suma((r) => r.letal.probabilidad),
    states: [...estados.values()],
  };
}

/** Destinatario de un ataque preparado: ahora no le pasa nada (el golpe se resolverá en la UT anunciada). */
function sinEfecto(state: MatchState, unitId: string): ForecastTarget | null {
  const t = state.units[unitId];
  if (!t) return null;
  const pv = t.maxPv - t.damage;
  return {
    unitId,
    label: unitLabel(state, unitId),
    pv,
    maxPv: t.maxPv,
    heal: false,
    hitChance: 0,
    critChance: 0,
    expected: 0,
    min: 0,
    max: 0,
    pvAfter: pv,
    pvAfterMin: pv,
    pvAfterMax: pv,
    killChance: 0,
    states: [],
  };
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
  fuentes?: PreviewSources,
): Forecast | null {
  const u = activeUnit(state);
  if (!u || state.status !== "playing") return null;
  const actionId = action.kind === "arma" ? action.actionId : action.spellId;
  // El panel distingue arma de hechizo: una acción del otro tipo no se pronostica.
  if (!(action.kind === "arma" ? catalog.weapons : catalog.spells)[actionId]) return null;
  // D-8 (DEC-095): con desglose, para la frase del bocadillo; `fuentes` aporta los orígenes de La Senda.
  const p = previewStrike(state, catalog, {
    attackerId: u.id,
    actionId,
    target: cell,
    malla: n,
    ...(fuentes ? { fuentes } : {}),
  });
  if (!p.ok) return null;

  const main = unitAt(state, cell)?.id;
  const targets: ForecastTarget[] = [];
  if (p.preparado) {
    const t = main === undefined ? null : sinEfecto(state, main);
    if (t) targets.push(t);
  } else {
    // Destinatarios en orden: el de la casilla objetivo, el resto del área y los del efecto de fallo.
    const ramas = new Map<string, Rama[]>();
    for (const r of [p.objetivo, ...p.otros, ...(p.fallo?.efectos ?? [])]) {
      if (r) ramas.set(r.unitId, [...(ramas.get(r.unitId) ?? []), r]);
    }
    const ids = [...ramas.keys()].sort((a, b) => Number(b === main) - Number(a === main));
    for (const id of ids) {
      const t = mezclar(state, id, ramas.get(id) ?? []);
      if (t) targets.push(t);
    }
  }

  const attackerPv = u.maxPv - u.damage;
  const c =
    p.preparado || !p.contraataque || p.contraataque.probabilidad <= 0 ? null : p.contraataque;
  return {
    kind: action.kind,
    actionName: p.nombre,
    attackerId: u.id,
    cell,
    targets,
    counter: c
      ? {
          defenderId: c.atacanteId,
          weaponName: catalog.weapons[c.actionId]?.name ?? c.actionId,
          chance: c.probabilidad,
          expected: c.probabilidad * c.tipico.esperado,
          min: c.min,
          max: c.max,
          attackerPvAfter:
            c.probabilidad * c.pvRestantes.tipico.esperado + (1 - c.probabilidad) * attackerPv,
          attackerKillChance: c.probabilidad * c.letal.probabilidad,
        }
      : null,
    failChance: p.fallo?.probabilidad ?? 0,
    preparedUt: p.preparado?.ut ?? null,
    timeline: timelineForAction(state, catalog, action),
    samples: p.muestras,
    prevision: p,
  };
}
