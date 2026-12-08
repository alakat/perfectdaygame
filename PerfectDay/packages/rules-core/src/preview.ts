/**
 * Previsión de golpes en el núcleo (DEC-095; sustituye el cálculo que DEC-048 dejaba en el cliente).
 *
 * previewStrike() NO reimplementa la fórmula: resuelve la intención real con decide() (y advance() para el golpe
 * diferido de un ataque preparado) sobre un estado hipotético y un generador guionizado (DEC-008), y resume los
 * eventos. Por construcción recoge atributos efectivos, apoyos, estados, áreas, fallo del hechizo y contraataque,
 * y sigue sola cualquier cambio de la fórmula.
 *
 * Tampoco supone cuántas tiradas consume cada golpe: descubre en los eventos qué sucesos llevan tiradas (`rolls`)
 * y recorre cada uno como un «nudo» propio, con una malla determinista sobre SUS tiradas y las anteriores fijas.
 * Las cifras de cada nudo son exactas sobre la malla; la probabilidad de un nudo hijo (el contraataque, el efecto
 * tras el lanzamiento) es la fracción de la malla del padre en la que aparece.
 *
 * Límite conocido: se evalúa con el estado ACTUAL (posiciones, apoyos y estados de ahora). Si el golpe ocurre más
 * tarde (unidad no activa, ataque preparado), lo que cambie hasta entonces no está previsto.
 */
import type { Attr, Catalog, Effect, HitFn, DamageFn, Id } from "@perfectday/content";
import { applyAll } from "./apply";
import { attrLayers, effectiveAttrs, explainAttr } from "./attrs";
import type { AttrPart, AttrSource, SupportRole } from "./attrs";
import { critReasons, type CritCause, type CritReason } from "./critico";
import { decide } from "./decide";
import type { DomainEvent } from "./events";
import { explainStrike } from "./formulas";
import type { Cell } from "./grid";
import { floorEuclid, inBounds, sameCell } from "./grid";
import type { Intent, RuleErrorCode } from "./intents";
import { advance } from "./match";
import { ROLL_MAX, ROLL_MIN, scriptedRng } from "./rng";
import type { MatchState, UnitState } from "./state";
import { unitAt } from "./state";

/** Lado por defecto de la malla de tiradas (20 → pasos de 0,05: exacta para umbrales múltiplos de 0,05). */
export const PREVIEW_GRID = 20;

/** Procedencia de una entrada del catálogo que no es de serie (p. ej. una enseñanza de La Senda). */
export interface CatalogSource {
  readonly causa: string;
  readonly origen: string | null;
  readonly nombre: string;
}

/**
 * Orígenes que el núcleo no conoce y que quien crea la partida puede aportar para el desglose (La Senda). Son solo
 * etiquetas: no cambian ninguna cifra de la previsión.
 */
export interface PreviewSources {
  /** Ajustes ya sumados en `UnitState.attrs`, por id de unidad en la partida ("A1", "B2"…). */
  readonly attrs?: Readonly<Record<string, readonly AttrSource[]>>;
  /** Procedencia de las armas, hechizos y apoyos de una unidad: por id de unidad en la partida y por id de catálogo. */
  readonly catalogo?: Readonly<Record<string, Readonly<Record<Id, CatalogSource>>>>;
}

export interface StrikePreviewInput {
  /** Cualquier unidad viva, no solo la activa. */
  readonly attackerId: string;
  /** Id de un arma o de un hechizo de la unidad. */
  readonly actionId: Id;
  /** Objetivo: una unidad… */
  readonly targetId?: string;
  /** …o una casilla (áreas y hechizos sobre casilla). Si van los dos, manda `target`. */
  readonly target?: Cell;
  /** Casilla hipotética desde la que golpea (por defecto, la suya). No se comprueba que pueda llegar. */
  readonly from?: Cell;
  /** Lado de la malla por tirada; por defecto PREVIEW_GRID. */
  readonly malla?: number;
  /** Orígenes externos para el desglose. */
  readonly fuentes?: PreviewSources;
  /** false para omitir el desglose (más rápido si solo interesan las cifras). */
  readonly desglose?: boolean;
}

/** Banda de un importe en PV: extremos posibles y banda típica. */
export interface BandaPrevista {
  readonly min: number;
  readonly max: number;
  readonly tipico: BandaTipica;
}

/**
 * «Típico»: lo que pasa 8 de cada 10 veces. `p10` y `p90` son los percentiles 10 y 90 (el menor valor cuya
 * probabilidad acumulada llega al 10 % y al 90 %), `mediana` el 50 y `esperado` la media.
 */
export interface BandaTipica {
  readonly p10: number;
  readonly p90: number;
  readonly mediana: number;
  readonly esperado: number;
}

export interface OrigenSumando {
  readonly tipo: "arma" | "hechizo" | "unidad" | "ajuste" | "estado" | "apoyo";
  /** Id del arma, hechizo, estado o apoyo; en un ajuste, el del elemento que lo causa (o null). */
  readonly id: string | null;
  readonly nombre: string;
  /** Unidad de la partida de la que sale: la dueña del atributo o la que da el apoyo. */
  readonly unitId: string | null;
  /** Causa de un ajuste ("reliquia", "afinidad", "rango"…); null en lo demás. */
  readonly causa: string | null;
  /** Procedencia del arma, hechizo o apoyo si no es de serie (p. ej. una enseñanza); null si lo es. */
  readonly procedencia: CatalogSource | null;
}

/**
 * Sumando del desglose. Parte "bruto": unidades de daño (× escala = PV). Parte "impacto": fracción del
 * multiplicador (0,2 = +20 %). Parte "plano": PV directos de un efecto sin fórmula de golpe.
 */
export interface Sumando {
  readonly parte: "bruto" | "impacto" | "plano";
  readonly clave:
    "arma" | "atributo" | "ajuste" | "estado" | "apoyo" | "base" | "suelo" | "distancia" | "efecto";
  readonly lado: "atacante" | "defensor" | null;
  readonly attr: Attr | null;
  readonly etiqueta: string;
  readonly valor: number;
  readonly origen: OrigenSumando | null;
}

export interface DesgloseGolpe {
  /** "golpe": fórmula de dos fases; el resto son efectos de hechizo sin fórmula; "estado": solo aplica estados. */
  readonly formula: "golpe" | "plano" | "porcentajeVit" | "cura" | "muerte" | "estado";
  /** Fuerza bruta (suma de los sumandos "bruto") y multiplicador de impacto con la tirada central (suma de "impacto"). */
  readonly bruto: number | null;
  readonly impacto: number | null;
  /** Multiplicador de impacto con la peor y la mejor tirada. */
  readonly suerte: { readonly min: number; readonly max: number } | null;
  /** Diferencia de ataque y defensa del impacto y su efecto sobre el multiplicador (0,2 = +20 %). */
  readonly ventaja: {
    readonly ataque: { readonly attr: Attr; readonly valor: number };
    readonly defensa: { readonly attr: Attr; readonly valor: number };
    readonly diferencia: number;
    readonly efecto: number;
  } | null;
  readonly critico: { readonly probabilidad: number; readonly multiplicador: number } | null;
  readonly roce: { readonly probabilidad: number; readonly multiplicador: number } | null;
  /** Escala de daño: PV = redondeo(bruto × impacto × multiplicador × escala). */
  readonly escala: number;
  /** Importe en PV con las tiradas centrales (sin suerte, sin crítico ni roce): el que resuelve el motor. */
  readonly central: number;
  readonly sumandos: readonly Sumando[];
}

/**
 * Lo que un golpe o efecto le hace a UNA unidad. Todas las cifras son condicionadas a que el efecto ocurra;
 * `probabilidad` dice cuánto de probable es que ocurra (1 para el objetivo de un arma).
 */
export interface PrevisionGolpe {
  readonly unitId: string;
  readonly nombre: string;
  /** Quién lo causa y con qué acción (en el contraataque, el defensor y su arma de contraataque). */
  readonly atacanteId: string;
  readonly actionId: Id;
  readonly probabilidad: number;
  /** El efecto cura: los importes son PV recuperados. */
  readonly cura: boolean;
  /** PV actuales y máximos de la unidad antes del golpe. */
  readonly pv: number;
  readonly maxPv: number;
  /** Daño (o cura) en PV: mínimo y máximo posibles, y banda típica. */
  readonly min: number;
  readonly max: number;
  readonly tipico: BandaTipica;
  /** Probabilidad de que cambie los PV, de crítico y de roce. */
  readonly acierto: number;
  readonly critico: number;
  readonly roce: number;
  /**
   * Causas del crítico condicional (DEC-096) en la resolución de referencia: «preparado», «estado», «apoyo».
   * Vacío si el golpe no es crítico o si el crítico va por tirada (reglas originales).
   */
  readonly criticoPor: readonly CritCause[];
  /**
   * Las mismas causas con lo que las hace verdad (qué estado lleva el objetivo, quién apoya), para que la interfaz
   * diga POR QUÉ el golpe es crítico sin mirar las reglas (DEC-079, DEC-095, DEC-096).
   */
  readonly criticoMotivos: readonly CritReason[];
  readonly letal: {
    /** Probabilidad de que muera. */
    readonly probabilidad: number;
    /** Muere hasta con el daño mínimo. */
    readonly seguro: boolean;
    /** Muere con alguna tirada. */
    readonly posible: boolean;
  };
  /** PV que le quedan. */
  readonly pvRestantes: BandaPrevista;
  /** Estados alterados que recibe. */
  readonly estados: readonly {
    readonly stateId: Id;
    readonly nombre: string;
    readonly probabilidad: number;
  }[];
  readonly desglose: DesgloseGolpe | null;
}

export interface StrikePreviewOk {
  readonly ok: true;
  readonly tipo: "arma" | "hechizo";
  readonly actionId: Id;
  readonly nombre: string;
  readonly attackerId: string;
  /** Casilla desde la que se golpea y casilla objetivo. */
  readonly from: Cell;
  readonly target: Cell;
  /** La unidad de la casilla objetivo; null si la casilla está vacía o el efecto no la toca. */
  readonly objetivo: PrevisionGolpe | null;
  /** Otras unidades afectadas (área, efectos sobre el propio lanzador). */
  readonly otros: readonly PrevisionGolpe[];
  /** Contraataque que recibiría el atacante; null si no puede haberlo. */
  readonly contraataque: PrevisionGolpe | null;
  /**
   * Ataque preparado: UT en la que impacta. `objetivo`, `otros` y `contraataque` describen entonces ese impacto
   * diferido, calculado con el estado actual.
   */
  readonly preparado: { readonly ut: number } | null;
  /** Hechizos: probabilidad de fallo y lo que hace el efecto de fallo. null en las armas. */
  readonly fallo: {
    readonly probabilidad: number;
    readonly efectos: readonly PrevisionGolpe[];
  } | null;
  /** UT que cuesta la acción y UT de la siguiente activación del atacante (null si la partida acaba o muere siempre). */
  readonly costeUt: number | null;
  readonly proximaUt: number | null;
  /** Resoluciones del motor con peso por nudo (malla²). */
  readonly muestras: number;
}

export type PreviewErrorCode = RuleErrorCode | "OBJETIVO_INVALIDO";

export type StrikePreview =
  | StrikePreviewOk
  | { readonly ok: false; readonly reason: PreviewErrorCode; readonly message: string };

// --- Malla determinista -------------------------------------------------------------------------------------------

interface Point {
  readonly vals: readonly number[];
  /** Peso entero en las medias y probabilidades: 1 = punto de la malla; 0 = solo amplía los extremos. */
  readonly w: number;
  readonly centre: boolean;
}

/** Multiplicadores coprimos con malla² para nudos de 3 o más tiradas (recorridos descorrelados). */
const STRIDES = [1, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];

/**
 * Puntos de un nudo con `m` tiradas. Con 1 o 2 tiradas, el producto de los puntos medios de la malla (peso
 * uniforme) más las tiradas extremas del generador (peso 0); con más, un muestreo estratificado y las esquinas.
 * Siempre incluye el punto central (todas las tiradas a 0,5, peso 0), que es el de referencia del desglose.
 */
function gridPoints(m: number, n: number): Point[] {
  if (m === 0) return [{ vals: [], w: 1, centre: true }];
  const total = n * n;
  const out: Point[] = [{ vals: Array<number>(m).fill(0.5), w: 0, centre: true }];
  if (m === 1) {
    for (let i = 0; i < total; i++) out.push({ vals: [(i + 0.5) / total], w: 1, centre: false });
    out.push({ vals: [ROLL_MIN], w: 0, centre: false }, { vals: [ROLL_MAX], w: 0, centre: false });
    return out;
  }
  if (m === 2) {
    const axis: { v: number; w: number }[] = [{ v: ROLL_MIN, w: 0 }];
    for (let i = 0; i < n; i++) axis.push({ v: (i + 0.5) / n, w: 1 });
    axis.push({ v: ROLL_MAX, w: 0 });
    for (const a of axis)
      for (const b of axis) out.push({ vals: [a.v, b.v], w: a.w * b.w, centre: false });
    return out;
  }
  for (let i = 0; i < total; i++) {
    const vals: number[] = [];
    for (let j = 0; j < m; j++) {
      vals.push((((i * (STRIDES[j % STRIDES.length] ?? 1) + j * 7) % total) + 0.5) / total);
    }
    out.push({ vals, w: 1, centre: false });
  }
  const dims = Math.min(m, 8);
  for (let mask = 0; mask < 1 << dims; mask++) {
    const vals: number[] = [];
    for (let j = 0; j < m; j++) vals.push((mask >> (j % dims)) & 1 ? ROLL_MAX : ROLL_MIN);
    out.push({ vals, w: 0, centre: false });
  }
  return out;
}

// --- Recorrido de nudos -------------------------------------------------------------------------------------------

type Strike = Extract<DomainEvent, { type: "AttackResolved" | "CounterAttackResolved" }>;
type SpellEffect = Extract<DomainEvent, { type: "SpellEffectResolved" }>;

interface Runner {
  readonly base: MatchState;
  run(rolls: readonly number[]): readonly DomainEvent[];
}

const hasRolls = (e: DomainEvent): boolean => "rolls" in e && e.rolls.length > 0;
const rollCount = (e: DomainEvent): number => ("rolls" in e ? e.rolls.length : 0);

function nodeKey(e: DomainEvent): string {
  switch (e.type) {
    case "AttackResolved":
    case "CounterAttackResolved":
      return `${e.type}|${e.attackerId}|${e.defenderId}`;
    case "SpellEffectResolved":
      return `${e.type}|${e.casterId}|${e.targetId}|${String(e.failure)}`;
    case "SpellCast":
    case "SpellFailed":
      return `lanzamiento|${e.casterId}`;
    default:
      return e.type;
  }
}

interface Touch {
  delta: number;
  crit: boolean;
  weak: boolean;
  states: string[];
  /** Suceso que le cambia los PV (para el desglose) y su posición en la lista de eventos. */
  event: Strike | SpellEffect | null;
  eventIndex: number;
}

interface Obs {
  readonly w: number;
  readonly delta: number;
  readonly crit: boolean;
  readonly weak: boolean;
  readonly states: readonly string[];
  readonly dead: boolean;
  readonly pvAfter: number;
}

interface Entry {
  readonly unitId: string;
  readonly fallo: boolean;
  readonly contra: boolean;
  /** Probabilidad del nudo en el que aparece y peso total de su malla. */
  readonly nodeProb: number;
  readonly weight: number;
  readonly obs: Obs[];
  /** Muestra de referencia para el desglose: la central si la unidad aparece en ella. */
  ref: { events: readonly DomainEvent[]; touch: Touch; centre: boolean } | null;
  readonly base: MatchState;
}

interface Exploration {
  readonly entries: Entry[];
  failChance: number;
  queued: Extract<DomainEvent, { type: "PreparedAttackQueued" }> | null;
  ended: Extract<DomainEvent, { type: "ActivationEnded" }> | null;
}

const MAX_NODES = 64;

function explore(runner: Runner, n: number, pad: readonly number[], out: Exploration): void {
  interface Node {
    readonly prefix: readonly number[];
    readonly depth: number;
    readonly prob: number;
  }
  const seen = new Set<string>();
  const queue: Node[] = [{ prefix: [], depth: 0, prob: 1 }];
  for (let guard = 0; guard < MAX_NODES; guard++) {
    const node = queue.shift();
    if (!node) break;
    const probe = runner.run([...node.prefix, ...pad]);
    const probeRolls = probe.filter(hasRolls);
    const own = probeRolls[node.depth];
    const m = own ? rollCount(own) : 0;
    const entries = new Map<string, Entry>();
    const children = new Map<string, { w: number; prefix: readonly number[]; rank: number }>();
    let failW = 0;
    const points = gridPoints(m, n);
    // Peso total del nudo: los pesos son enteros para que las fracciones salgan exactas.
    const weight = points.reduce((s, p) => s + p.w, 0);
    for (const p of points) {
      const rolls = [...node.prefix, ...p.vals, ...pad];
      const events = p.centre ? probe : runner.run(rolls);
      const after = applyAll({ ...runner.base, rng: scriptedRng(rolls) }, events);
      const rollIdx: number[] = [];
      events.forEach((e, i) => {
        if (hasRolls(e)) rollIdx.push(i);
      });
      const idx = rollIdx[node.depth];
      const start = node.depth === 0 || idx === undefined ? 0 : idx;
      const end = idx === undefined ? events.length : (rollIdx[node.depth + 1] ?? events.length);
      const failed = events.some((e) => e.type === "SpellFailed");
      if (node.depth === 0 && failed) failW += p.w;

      const touches = new Map<string, Touch>();
      const touch = (id: string): Touch => {
        let t = touches.get(id);
        if (!t) {
          t = { delta: 0, crit: false, weak: false, states: [], event: null, eventIndex: -1 };
          touches.set(id, t);
        }
        return t;
      };
      for (let i = start; i < end; i++) {
        const e = events[i];
        if (!e) continue;
        switch (e.type) {
          case "AttackResolved":
          case "CounterAttackResolved": {
            const t = touch(e.defenderId);
            t.delta += e.damage;
            t.crit ||= e.crit;
            t.weak ||= e.weak;
            t.event ??= e;
            if (t.eventIndex < 0) t.eventIndex = i;
            break;
          }
          case "SpellEffectResolved": {
            const t = touch(e.targetId);
            t.delta += e.damageDelta;
            t.crit ||= e.crit;
            t.weak ||= e.weak;
            t.event ??= e;
            if (t.eventIndex < 0) t.eventIndex = i;
            break;
          }
          case "StateApplied":
            touch(e.targetId).states.push(e.stateId);
            break;
          case "PreparedAttackQueued":
            out.queued ??= e;
            break;
          case "ActivationEnded":
            out.ended ??= e;
            break;
          default:
            break;
        }
      }
      const dead = new Set<string>();
      for (const e of events) if (e.type === "UnitDied") dead.add(e.unitId);
      for (const [unitId, t] of touches) {
        // El contraataque se reconoce por el suceso que toca a la unidad, no por el nudo: con el daño sin tiradas
        // (DEC-096) el golpe y su contraataque caen en el mismo nudo.
        const contra = t.event?.type === "CounterAttackResolved";
        const k = `${unitId}|${String(failed)}|${String(contra)}`;
        let entry = entries.get(k);
        if (!entry) {
          entry = {
            unitId,
            fallo: failed,
            contra,
            nodeProb: node.prob,
            weight,
            obs: [],
            ref: null,
            base: runner.base,
          };
          entries.set(k, entry);
        }
        const u = after.units[unitId];
        entry.obs.push({
          w: p.w,
          delta: t.delta,
          crit: t.crit,
          weak: t.weak,
          states: t.states,
          dead: dead.has(unitId),
          pvAfter: u ? Math.max(0, u.maxPv - u.damage) : 0,
        });
        if (!entry.ref || (p.centre && !entry.ref.centre)) {
          entry.ref = { events, touch: t, centre: p.centre };
        }
      }

      const next = rollIdx[node.depth + 1];
      const child = idx === undefined || next === undefined ? undefined : events[next];
      if (child) {
        const k = nodeKey(child);
        // Prefijo del hijo: preferimos la muestra central, luego una con peso, luego una extrema.
        const rank = p.centre ? 2 : p.w > 0 ? 1 : 0;
        const prev = children.get(k);
        const prefix = [...node.prefix, ...p.vals];
        if (!prev) children.set(k, { w: p.w, prefix, rank });
        else
          children.set(k, {
            w: prev.w + p.w,
            prefix: rank > prev.rank ? prefix : prev.prefix,
            rank: Math.max(rank, prev.rank),
          });
      }
    }
    if (node.depth === 0) out.failChance = failW / weight;
    out.entries.push(...entries.values());
    for (const [k, c] of children) {
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ prefix: c.prefix, depth: node.depth + 1, prob: (node.prob * c.w) / weight });
    }
  }
}

// --- Resumen ------------------------------------------------------------------------------------------------------

/** Menor valor cuyo peso acumulado llega a la fracción `q` del total (pesos enteros). */
function quantile(sorted: readonly { v: number; w: number }[], total: number, q: number): number {
  let acc = 0;
  for (const x of sorted) {
    acc += x.w;
    if (acc >= q * total - 1e-9) return x.v;
  }
  return sorted.at(-1)?.v ?? 0;
}

function banda(obs: readonly Obs[], value: (o: Obs) => number): BandaPrevista {
  const weighted = obs.filter((o) => o.w > 0);
  // Sin muestras con peso (el efecto solo aparece con tiradas extremas), todas cuentan por igual.
  const pool = weighted.length > 0 ? weighted : obs;
  const xs = pool
    .map((o) => ({ v: value(o), w: weighted.length > 0 ? o.w : 1 }))
    .sort((a, b) => a.v - b.v);
  const total = xs.reduce((s, x) => s + x.w, 0);
  const all = obs.map(value);
  return {
    min: Math.min(...all),
    max: Math.max(...all),
    tipico: {
      p10: quantile(xs, total, 0.1),
      p90: quantile(xs, total, 0.9),
      mediana: quantile(xs, total, 0.5),
      esperado: xs.reduce((s, x) => s + x.v * x.w, 0) / total,
    },
  };
}

/** Fracción (con peso) de las muestras que cumplen la condición, condicionada a que el efecto ocurra. */
function share(obs: readonly Obs[], pred: (o: Obs) => boolean): number {
  const weighted = obs.filter((o) => o.w > 0);
  if (weighted.length === 0) return obs.filter(pred).length / Math.max(1, obs.length);
  const total = weighted.reduce((s, o) => s + o.w, 0);
  return weighted.reduce((s, o) => (pred(o) ? s + o.w : s), 0) / total;
}

interface Ctx {
  readonly catalog: Catalog;
  readonly target: Cell;
  readonly fuentes: PreviewSources | undefined;
  readonly desglose: boolean;
}

function attrSumandos(
  ctx: Ctx,
  pre: MatchState,
  u: UnitState,
  role: SupportRole,
  parte: "bruto" | "impacto",
  attr: Attr,
  coef: number,
): Sumando[] {
  const lado = role === "attack" ? "atacante" : "defensor";
  const parts = explainAttr(
    u.attrs,
    attrLayers(pre, ctx.catalog, u, role),
    attr,
    ctx.fuentes?.attrs?.[u.id],
  );
  return parts.map((p: AttrPart): Sumando => {
    const valor = coef * p.delta;
    const s = p.source;
    if (p.kind === "base" || s === null) {
      return {
        parte,
        clave: "atributo",
        lado,
        attr,
        etiqueta: `${attr} de ${u.name}`,
        valor,
        origen: {
          tipo: "unidad",
          id: u.unitId,
          nombre: u.name,
          unitId: u.id,
          causa: null,
          procedencia: null,
        },
      };
    }
    if ("causa" in s) {
      return {
        parte,
        clave: "ajuste",
        lado,
        attr,
        etiqueta: s.nombre,
        valor,
        origen: {
          tipo: "ajuste",
          id: s.origen,
          nombre: s.nombre,
          unitId: u.id,
          causa: s.causa,
          procedencia: null,
        },
      };
    }
    if (s.kind === "state") {
      const nombre = ctx.catalog.states[s.stateId]?.name ?? s.stateId;
      return {
        parte,
        clave: "estado",
        lado,
        attr,
        etiqueta: nombre,
        valor,
        origen: {
          tipo: "estado",
          id: s.stateId,
          nombre,
          unitId: u.id,
          causa: null,
          procedencia: null,
        },
      };
    }
    const nombre = ctx.catalog.supports[s.supportId]?.name ?? s.supportId;
    const quien = pre.units[s.providerId]?.name ?? s.providerId;
    return {
      parte,
      clave: "apoyo",
      lado,
      attr,
      etiqueta: `${nombre} (${quien})`,
      valor,
      origen: {
        tipo: "apoyo",
        id: s.supportId,
        nombre,
        unitId: s.providerId,
        causa: null,
        procedencia: ctx.fuentes?.catalogo?.[s.providerId]?.[s.supportId] ?? null,
      },
    };
  });
}

function strikeBreakdown(
  ctx: Ctx,
  pre: MatchState,
  att: UnitState,
  def: UnitState,
  action: { tipo: "arma" | "hechizo"; id: Id; nombre: string },
  fn: { hit: HitFn; damage: DamageFn; strength: number },
  distance: number,
  central: number,
  critico: number,
  roce: number,
): DesgloseGolpe {
  const a = effectiveAttrs(pre, ctx.catalog, att, "attack");
  const d = effectiveAttrs(pre, ctx.catalog, def, "defense");
  const ex = explainStrike(fn.hit, fn.damage, fn.strength, a, d, distance);
  const sumandos: Sumando[] = [];
  let efecto = 0;
  for (const t of ex.terms) {
    if ((t.kind === "atacante" || t.kind === "defensor") && t.attr && t.coef !== undefined) {
      const atacante = t.kind === "atacante";
      sumandos.push(
        ...attrSumandos(
          ctx,
          pre,
          atacante ? att : def,
          atacante ? "attack" : "defense",
          t.part,
          t.attr,
          t.coef,
        ),
      );
      if (t.part === "impacto") efecto += t.value;
      continue;
    }
    if (t.kind === "arma") {
      sumandos.push({
        parte: t.part,
        clave: "arma",
        lado: "atacante",
        attr: null,
        etiqueta: `${action.nombre} (fuerza)`,
        valor: t.value,
        origen: {
          tipo: action.tipo,
          id: action.id,
          nombre: action.nombre,
          unitId: att.id,
          causa: null,
          procedencia: ctx.fuentes?.catalogo?.[att.id]?.[action.id] ?? null,
        },
      });
      continue;
    }
    sumandos.push({
      parte: t.part,
      clave: t.kind === "distancia" ? "distancia" : t.kind === "suelo" ? "suelo" : "base",
      lado: null,
      attr: null,
      etiqueta:
        t.kind === "distancia"
          ? `Caída por distancia (${distance})`
          : t.kind === "suelo"
            ? t.part === "bruto"
              ? "Daño mínimo"
              : "Impacto mínimo"
            : "Impacto base",
      valor: t.value,
      origen: null,
    });
  }
  return {
    formula: "golpe",
    bruto: ex.bruto,
    impacto: ex.impacto,
    suerte: { min: ex.impactoMin, max: ex.impactoMax },
    ventaja: {
      ataque: { attr: fn.hit.attack, valor: a[fn.hit.attack] },
      defensa: { attr: fn.hit.defense, valor: d[fn.hit.defense] },
      diferencia: a[fn.hit.attack] - d[fn.hit.defense],
      efecto,
    },
    critico: { probabilidad: critico, multiplicador: ex.critMultiplier },
    roce: { probabilidad: roce, multiplicador: ex.weakMultiplier },
    escala: ctx.catalog.rules.damageScale,
    central,
    sumandos,
  };
}

function flatBreakdown(
  ctx: Ctx,
  effect: Effect,
  caster: UnitState,
  spell: { id: Id; nombre: string },
  central: number,
): DesgloseGolpe {
  let formula: DesgloseGolpe["formula"] = "estado";
  let etiqueta = spell.nombre;
  let attr: Attr | null = null;
  switch (effect.kind) {
    case "flatDamage":
      formula = "plano";
      attr = effect.attr;
      etiqueta = `${effect.coef} × ${effect.attr} de ${caster.name}`;
      break;
    case "heal":
      formula = "cura";
      attr = effect.attr;
      etiqueta = `${effect.coef} × ${effect.attr} de ${caster.name} (como mucho, el daño sufrido)`;
      break;
    case "percentVitDamage":
      formula = "porcentajeVit";
      etiqueta = `${effect.percent} % de los PV máximos`;
      break;
    case "death":
      formula = "muerte";
      etiqueta = "Muerte: todos los PV que le quedan";
      break;
    default:
      break;
  }
  return {
    formula,
    bruto: null,
    impacto: null,
    suerte: null,
    ventaja: null,
    critico: null,
    roce: null,
    escala: ctx.catalog.rules.damageScale,
    central,
    sumandos:
      formula === "estado"
        ? []
        : [
            {
              parte: "plano",
              clave: "efecto",
              lado: "atacante",
              attr,
              etiqueta,
              valor: central,
              origen: {
                tipo: "hechizo",
                id: spell.id,
                nombre: spell.nombre,
                unitId: caster.id,
                causa: null,
                procedencia: ctx.fuentes?.catalogo?.[caster.id]?.[spell.id] ?? null,
              },
            },
          ],
  };
}

function breakdown(ctx: Ctx, entry: Entry, critico: number, roce: number): DesgloseGolpe | null {
  const ref = entry.ref;
  if (!ref) return null;
  const ev = ref.touch.event;
  const central = Math.abs(ref.touch.delta);
  const none: DesgloseGolpe = {
    formula: "estado",
    bruto: null,
    impacto: null,
    suerte: null,
    ventaja: null,
    critico: null,
    roce: null,
    escala: ctx.catalog.rules.damageScale,
    central,
    sumandos: [],
  };
  if (!ev) return none;
  // Estado justo antes del suceso: el que usó el motor para sus atributos efectivos.
  const pre = applyAll(entry.base, ref.events.slice(0, ref.touch.eventIndex));
  if (ev.type === "SpellEffectResolved") {
    const spell = ctx.catalog.spells[ev.spellId];
    const caster = pre.units[ev.casterId];
    const target = pre.units[ev.targetId];
    if (!spell || !caster || !target) return none;
    const effect = ev.failure ? spell.failEffect : spell.effect;
    const action = { tipo: "hechizo" as const, id: spell.id, nombre: spell.name };
    if (effect.kind !== "damage") return flatBreakdown(ctx, effect, caster, action, central);
    return strikeBreakdown(
      ctx,
      pre,
      caster,
      target,
      action,
      effect,
      floorEuclid(ctx.target, target.pos),
      central,
      critico,
      roce,
    );
  }
  const weapon = ctx.catalog.weapons[ev.actionId];
  const att = pre.units[ev.attackerId];
  const def = pre.units[ev.defenderId];
  if (!weapon || !att || !def) return none;
  return strikeBreakdown(
    ctx,
    pre,
    att,
    def,
    { tipo: "arma", id: weapon.id, nombre: weapon.name },
    weapon,
    ev.distance,
    central,
    critico,
    roce,
  );
}

/**
 * DEC-096: detalle de las causas del crítico condicional del golpe de referencia. Las causas son las del suceso
 * (`critBy`, las que usó el motor); aquí solo se les pone nombre con el estado de justo antes del suceso.
 */
function critMotivos(ctx: Ctx, entry: Entry): readonly CritReason[] {
  const ref = entry.ref;
  const ev = ref?.touch.event;
  if (!ref || !ev || !("critBy" in ev) || !ev.critBy || ev.critBy.length === 0) return [];
  const por = ev.critBy;
  const pre = applyAll(entry.base, ref.events.slice(0, ref.touch.eventIndex));
  const att = pre.units[ev.type === "SpellEffectResolved" ? ev.casterId : ev.attackerId];
  const def = pre.units[ev.type === "SpellEffectResolved" ? ev.targetId : ev.defenderId];
  if (!att || !def) return por.map((causa) => ({ causa, estados: [], apoyos: [] }));
  const motivos = critReasons(pre, ctx.catalog, att, def, por.includes("preparado"));
  return por.map(
    (causa) => motivos.find((m) => m.causa === causa) ?? { causa, estados: [], apoyos: [] },
  );
}

function summarize(ctx: Ctx, entry: Entry, attackerId: string, actionId: Id): PrevisionGolpe {
  const u = entry.base.units[entry.unitId];
  const pv = u ? Math.max(0, u.maxPv - u.damage) : 0;
  const obs = entry.obs;
  const amount = banda(obs, (o) => Math.abs(o.delta));
  const critico = share(obs, (o) => o.crit);
  const roce = share(obs, (o) => o.weak);
  const stateIds: string[] = [];
  for (const o of obs) for (const s of o.states) if (!stateIds.includes(s)) stateIds.push(s);
  const ev = entry.ref?.touch.event ?? null;
  const present = obs.reduce((s, o) => s + o.w, 0);
  return {
    unitId: entry.unitId,
    nombre: u?.name ?? entry.unitId,
    atacanteId: ev && "attackerId" in ev ? ev.attackerId : attackerId,
    actionId: ev && "actionId" in ev ? ev.actionId : actionId,
    probabilidad: (entry.nodeProb * present) / entry.weight,
    cura: obs.some((o) => o.delta < 0),
    pv,
    maxPv: u?.maxPv ?? 0,
    min: amount.min,
    max: amount.max,
    tipico: amount.tipico,
    acierto: share(obs, (o) => o.delta !== 0),
    critico,
    roce,
    criticoPor: ev && "critBy" in ev && ev.critBy ? ev.critBy : [],
    criticoMotivos: critMotivos(ctx, entry),
    letal: {
      probabilidad: share(obs, (o) => o.dead),
      seguro: obs.every((o) => o.dead),
      posible: obs.some((o) => o.dead),
    },
    pvRestantes: banda(obs, (o) => o.pvAfter),
    estados: stateIds.map((stateId) => ({
      stateId,
      nombre: ctx.catalog.states[stateId]?.name ?? stateId,
      probabilidad: share(obs, (o) => o.states.includes(stateId)),
    })),
    desglose: ctx.desglose ? breakdown(ctx, entry, critico, roce) : null,
  };
}

// --- API ----------------------------------------------------------------------------------------------------------

const fail = (reason: PreviewErrorCode, message: string): StrikePreview => ({
  ok: false,
  reason,
  message,
});

/**
 * Estado hipotético en el que `attacker` tiene la activación y está en `from`. Si ya es la unidad activa se respeta
 * su activación en curso (tiempo ya gastado); si no, se le da una nueva en la UT de su próxima activación.
 */
function hypothetical(state: MatchState, attacker: UnitState, from: Cell): MatchState {
  const units = sameCell(from, attacker.pos)
    ? state.units
    : { ...state.units, [attacker.id]: { ...attacker, pos: from } };
  if (state.active?.unitId === attacker.id) return { ...state, units };
  const own = state.stack.find((a) => a.kind === "activation" && a.unitId === attacker.id);
  return {
    ...state,
    units,
    stack: state.stack.filter((a) => a !== own),
    active: {
      unitId: attacker.id,
      startedAt: Math.max(state.time, own?.ut ?? state.time),
      turnTime: 0,
      moved: false,
      chargeTries: 0,
      chargeSteps: 0,
    },
  };
}

/**
 * Previsión de un golpe (arma o hechizo) de CUALQUIER unidad sobre una unidad o casilla, opcionalmente desde una
 * casilla hipotética. Función pura y determinista: no altera el estado ni consume el generador de la partida.
 * Devuelve `ok: false` con el mismo motivo con el que el motor rechazaría la intención. DEC-095
 */
export function previewStrike(
  state: MatchState,
  catalog: Catalog,
  input: StrikePreviewInput,
): StrikePreview {
  const attacker = state.units[input.attackerId];
  if (!attacker?.alive) {
    return fail("UNIDAD_INEXISTENTE", `unidad inexistente: ${input.attackerId}`);
  }
  const weapon = catalog.weapons[input.actionId];
  const spell = weapon ? undefined : catalog.spells[input.actionId];
  if (!weapon && !spell) return fail("ACCION_INVALIDA", `acción inexistente: ${input.actionId}`);
  const from = input.from ?? attacker.pos;
  if (!inBounds(state.map, from))
    return fail("FUERA_DEL_CAMPO", "casilla de origen fuera del campo");
  const occ = unitAt(state, from);
  if (occ && occ.id !== attacker.id) {
    return fail("CASILLA_OCUPADA", `casilla de origen ocupada por ${occ.id}`);
  }
  let target = input.target;
  if (!target) {
    const t = input.targetId === undefined ? undefined : state.units[input.targetId];
    if (!t?.alive) return fail("OBJETIVO_INVALIDO", "el objetivo no existe o no está vivo");
    target = t.pos;
  }
  const cell: Cell = [target[0], target[1]];
  const n = Math.max(2, Math.trunc(input.malla ?? PREVIEW_GRID));
  const base = hypothetical(state, attacker, from);
  const intent: Intent = weapon
    ? { type: "Attack", unitId: attacker.id, actionId: weapon.id, target: cell }
    : { type: "Cast", unitId: attacker.id, spellId: input.actionId, target: cell };
  const pad = Array<number>(2 * state.unitOrder.length + 8).fill(0.5);

  const first = decide({ ...base, rng: scriptedRng(pad) }, intent, catalog);
  if (!first.ok) return fail(first.reason, first.message);

  const found: Exploration = { entries: [], failChance: 0, queued: null, ended: null };
  explore(
    {
      base,
      run: (rolls) => {
        const r = decide({ ...base, rng: scriptedRng(rolls) }, intent, catalog);
        return r.ok ? r.events : [];
      },
    },
    n,
    pad,
    found,
  );

  let entries = found.entries;
  const queued = found.queued;
  if (queued) {
    // Ataque preparado: el golpe diferido lo resuelve advance() con el suceso de la pila, sobre el estado actual.
    const later = applyAll({ ...base, rng: scriptedRng(pad) }, first.events);
    const impact: MatchState = {
      ...later,
      active: null,
      stack: later.stack.filter((a) => a.id === queued.accidentId),
    };
    const deferred: Exploration = { entries: [], failChance: 0, queued: null, ended: null };
    explore(
      { base: impact, run: (rolls) => advance({ ...impact, rng: scriptedRng(rolls) }, catalog) },
      n,
      pad,
      deferred,
    );
    entries = deferred.entries;
  }

  const ctx: Ctx = {
    catalog,
    target: cell,
    fuentes: input.fuentes,
    desglose: input.desglose ?? true,
  };
  const mainId = queued ? queued.defenderId : unitAt(base, cell)?.id;
  let objetivo: PrevisionGolpe | null = null;
  let contraataque: PrevisionGolpe | null = null;
  const otros: PrevisionGolpe[] = [];
  const efectosFallo: PrevisionGolpe[] = [];
  for (const e of entries) {
    const p = summarize(ctx, e, attacker.id, input.actionId);
    if (e.contra) contraataque ??= p;
    else if (e.fallo) efectosFallo.push(p);
    else if (e.unitId === mainId && !objetivo) objetivo = p;
    else otros.push(p);
  }
  const ended = found.ended;
  const spent = state.active?.unitId === attacker.id ? state.active.turnTime : 0;
  return {
    ok: true,
    tipo: weapon ? "arma" : "hechizo",
    actionId: input.actionId,
    nombre: weapon?.name ?? spell?.name ?? input.actionId,
    attackerId: attacker.id,
    from,
    target: cell,
    objetivo,
    otros,
    contraataque,
    preparado: queued ? { ut: queued.ut } : null,
    fallo: weapon ? null : { probabilidad: found.failChance, efectos: efectosFallo },
    costeUt: ended ? ended.turnTime - spent : null,
    proximaUt: ended ? ended.nextUt : null,
    muestras: n * n,
  };
}
