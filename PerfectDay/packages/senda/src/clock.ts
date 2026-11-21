/**
 * Reloj de la senda por tramos (DEC-065, ESP-012 §4.3 y §4.4 reglas 1 y 2): franjas, plazo y sus refuerzos,
 * vigilia, marchas y tramos de batalla. El reloj de la senda es un número del estado (`RunState.reloj`, tramos desde
 * el alba del día 1), nunca el reloj del sistema; el tramo es su única unidad.
 */
import type { EfectoReliquia, Franja, Luz, SendaConfig } from "@perfectday/content";
import type { RunState, SendaCtx } from "./types";

/** Configuraciones efectivas ya calculadas, por configuración base y ascensión (no cambia el resultado). */
const efectivas = new WeakMap<SendaConfig, Map<number, SendaConfig>>();

/**
 * Configuración con los ajustes de las ascensiones 1..ascension aplicados en orden (ESP-008 §10.2, ESP-009 §3.2).
 * Con la ascensión 0 es la base. Nadie la guarda: todas las funciones la derivan de `run.ascension`.
 */
export function effectiveConfig(ctx: SendaCtx, ascension: number): SendaConfig {
  const base = ctx.config;
  const niveles = base.ascensiones
    .filter((a) => a.nivel <= ascension)
    .sort((a, b) => a.nivel - b.nivel);
  if (niveles.length === 0) return base;
  let porNivel = efectivas.get(base);
  if (!porNivel) {
    porNivel = new Map();
    efectivas.set(base, porNivel);
  }
  const hecha = porNivel.get(ascension);
  if (hecha) return hecha;
  const c = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
  for (const a of niveles) {
    for (const aj of a.ajustes) {
      const partes = aj.ruta.split(".");
      const campo = partes.pop() as string;
      let obj: Record<string, unknown> = c;
      for (const k of partes) obj = obj[k] as Record<string, unknown>;
      const v = obj[campo] as number;
      obj[campo] =
        aj.op === "sumar" ? v + aj.valor : aj.op === "multiplicar" ? v * aj.valor : aj.valor;
    }
  }
  const out = c as unknown as SendaConfig;
  porNivel.set(ascension, out);
  return out;
}

/** Tramos de un día: 4 × tramosPorFranja. */
export const dayLength = (config: SendaConfig): number => 4 * config.reloj.tramosPorFranja;

const franjaDe = (config: SendaConfig, reloj: number) => {
  const T = config.reloj.tramosPorFranja;
  const D = dayLength(config);
  const m = ((reloj % D) + D) % D;
  const f = config.reloj.franjas[Math.floor(m / T)];
  if (!f) throw new Error("configuración sin franjas");
  return f;
};

/** Franja del tramo: franjas[floor((reloj mod D) / T)]. */
export function slotAt(config: SendaConfig, reloj: number): Franja {
  return franjaDe(config, reloj).id;
}

export function lightAt(config: SendaConfig, reloj: number): Luz {
  return franjaDe(config, reloj).luz;
}

/** Día (desde 1, empieza en el alba), franja y tramo dentro de la franja (desde 1). */
export function clockParts(
  config: SendaConfig,
  reloj: number,
): {
  readonly dia: number;
  readonly franja: Franja;
  readonly tramo: number;
  readonly tramosFranja: number;
} {
  const T = config.reloj.tramosPorFranja;
  const D = dayLength(config);
  return {
    dia: Math.floor(reloj / D) + 1,
    franja: slotAt(config, reloj),
    tramo: ((((reloj % D) + D) % D) % T) + 1,
    tramosFranja: T,
  };
}

/** Primer reloj posterior a `reloj` en que empieza esa franja. */
export function nextSlotStart(config: SendaConfig, reloj: number, franja: Franja): number {
  const T = config.reloj.tramosPorFranja;
  const D = dayLength(config);
  const idx = config.reloj.franjas.findIndex((f) => f.id === franja);
  const base = Math.floor(reloj / D) * D + Math.max(0, idx) * T;
  return base > reloj ? base : base + D;
}

/** Efectos de las reliquias, pactos y maldiciones que lleva la compañía, en orden de llegada. */
export function relicEffects(ctx: SendaCtx, run: RunState): readonly EfectoReliquia[] {
  const config = effectiveConfig(ctx, run.ascension);
  return run.reliquias.flatMap(
    (id) => config.reliquias.lista.find((r) => r.id === id)?.efectos ?? [],
  );
}

/** Producto de los factores de un tipo de efecto de reliquia (1 si no hay ninguno). */
export function relicFactor(
  ctx: SendaCtx,
  run: RunState,
  kind: "costeDescanso" | "curaDescanso" | "costeCurar" | "provisionesBatallaFactor",
): number {
  return relicEffects(ctx, run).reduce(
    (acc, e) => (e.kind === kind && "factor" in e ? acc * e.factor : acc),
    1,
  );
}

/** Plazo de la configuración efectiva. */
export function deadline(ctx: SendaCtx, run: RunState): number {
  return effectiveConfig(ctx, run.ascension).reloj.plazo;
}

/** Refuerzos del plazo: 0 hasta el plazo incluido; después, min(maxUnidades, ceil(retraso / tramosPorUnidad)). */
export function deadlineReinforcements(
  ctx: SendaCtx,
  run: RunState,
  reloj: number = run.reloj,
): number {
  const r = effectiveConfig(ctx, run.ascension).reloj.recargo;
  const plazo = deadline(ctx, run);
  if (reloj <= plazo) return 0;
  return Math.min(r.maxUnidades, Math.ceil((reloj - plazo) / r.tramosPorUnidad));
}

/** Tramos desde la última acampada que cuenta. */
export function awakeStretches(run: RunState): number {
  return run.reloj - run.ultimaAcampada;
}

/** Vigilia: más de reloj.vigilia.tramos sin acampar. */
export function inVigil(ctx: SendaCtx, run: RunState, reloj: number = run.reloj): boolean {
  const config = effectiveConfig(ctx, run.ascension);
  return reloj - run.ultimaAcampada > config.reloj.vigilia.tramos;
}

/** UT por tramo vigentes: reloj.utPorTramo más los efectos `utPorTramo`, con suelo utPorTramoMin. */
export function utPerStretch(ctx: SendaCtx, run: RunState): number {
  const r = effectiveConfig(ctx, run.ascension).reloj;
  const delta = relicEffects(ctx, run).reduce(
    (s, e) => s + (e.kind === "utPorTramo" ? e.delta : 0),
    0,
  );
  return Math.max(r.utPorTramoMin, r.utPorTramo + delta);
}

/**
 * Tramos que gasta una batalla (o una parada con varios asaltos) de `ut` UT en total:
 * max(tramosMinBatalla, floor(ut / utPerStretch)) − gratis + extra, nunca menos de 0. Única conversión de UT a
 * tramos (DEC-065).
 */
export function battleStretches(ctx: SendaCtx, run: RunState, ut: number): number {
  const r = effectiveConfig(ctx, run.ascension).reloj;
  let gratis = 0;
  let extra = 0;
  for (const e of relicEffects(ctx, run)) {
    if (e.kind === "tramosBatalla") {
      gratis += e.gratis;
      extra += e.extra;
    }
  }
  const base = Math.max(r.tramosMinBatalla, Math.floor(Math.max(0, ut) / utPerStretch(ctx, run)));
  return Math.max(0, base - gratis + extra);
}

/** Tramos de una marcha: max(marchaMin, ceil((base + Σ tramos) × Π factor × marchaSiguiente)). */
export function marchStretches(ctx: SendaCtx, run: RunState, base: number): number {
  const config = effectiveConfig(ctx, run.ascension);
  let suma = 0;
  let factor = 1;
  for (const e of relicEffects(ctx, run)) {
    if (e.kind === "marcha") {
      suma += e.tramos;
      factor *= e.factor;
    }
  }
  return Math.max(
    config.reloj.marchaMin,
    Math.ceil((base + suma) * factor * run.marchaSiguiente - 1e-9),
  );
}
