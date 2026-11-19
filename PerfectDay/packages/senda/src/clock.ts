/**
 * Reloj de la senda, franjas, plazo y vigilia (DEC-055, ESP-009 §3.3 regla 9). El reloj de la senda es un número
 * del estado (`RunState.reloj`), nunca el reloj del sistema. 1440 y 60 son aritmética del reloj, no balance.
 */
import type { EfectoReliquia, Franja, Luz, SendaConfig } from "@perfectday/content";
import type { RunState, SendaCtx } from "./types";

const DIA = 1440;
const HORA = 60;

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

const franjaDe = (config: SendaConfig, reloj: number) => {
  const m = ((reloj % DIA) + DIA) % DIA;
  const franjas = config.reloj.franjas;
  let f = franjas[franjas.length - 1];
  for (const x of franjas) if (x.desde <= m) f = x;
  if (!f) throw new Error("configuración sin franjas");
  return f;
};

/** Franja del minuto del día reloj % 1440; antes de la primera, la última de la lista. */
export function slotAt(config: SendaConfig, reloj: number): Franja {
  return franjaDe(config, reloj).id;
}

export function lightAt(config: SendaConfig, reloj: number): Luz {
  return franjaDe(config, reloj).luz;
}

/** Día de calendario (cambia a las 00:00), hora y minuto: 360 → día 1, 06:00. */
export function clockParts(reloj: number): {
  readonly dia: number;
  readonly hora: number;
  readonly minuto: number;
} {
  const m = reloj % DIA;
  return { dia: Math.floor(reloj / DIA) + 1, hora: Math.floor(m / HORA), minuto: m % HORA };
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
  kind: "costeDescanso" | "curaDescanso" | "costeCurar" | "minutosPorUT",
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

/** Minutos por UT vigentes: reloj.minutosPorUT por el producto de los efectos `minutosPorUT` de las reliquias. */
export function minutesPerUt(ctx: SendaCtx, run: RunState): number {
  const config = effectiveConfig(ctx, run.ascension);
  return config.reloj.minutosPorUT * relicFactor(ctx, run, "minutosPorUT");
}

/** Minutos del reloj de la senda que consume una batalla de `ut` UT (DEC-055). Única conversión de UT a minutos. */
export function battleMinutes(ctx: SendaCtx, run: RunState, ut: number): number {
  return Math.max(1, Math.round(ut * minutesPerUt(ctx, run)));
}

/** Recargo del plazo: 0 hasta el plazo incluido; después, recargoPorHora por hora empezada, con tope. */
export function deadlineSurcharge(ctx: SendaCtx, run: RunState, reloj: number = run.reloj): number {
  const config = effectiveConfig(ctx, run.ascension);
  const plazo = deadline(ctx, run);
  if (reloj <= plazo) return 0;
  const horas = Math.ceil((reloj - plazo) / HORA);
  // Redondeo a 6 decimales para que 0.1 × 3 no dé 0.30000000000000004.
  return Math.min(
    config.reloj.recargoMax,
    Math.round(config.reloj.recargoPorHora * horas * 1e6) / 1e6,
  );
}

/** Minutos desde la última acampada que cuenta. */
export function awakeMinutes(run: RunState): number {
  return run.reloj - run.ultimaAcampada;
}

/** Vigilia: más de reloj.vigilia.horas sin acampar. */
export function inVigil(ctx: SendaCtx, run: RunState, reloj: number = run.reloj): boolean {
  const config = effectiveConfig(ctx, run.ascension);
  return reloj - run.ultimaAcampada > config.reloj.vigilia.horas * HORA;
}

/** Duración efectiva de una marcha (ESP-009 §3.3 regla 9). */
export function marchMinutes(ctx: SendaCtx, run: RunState, base: number): number {
  const config = effectiveConfig(ctx, run.ascension);
  let suma = 0;
  let factor = 1;
  for (const e of relicEffects(ctx, run)) {
    if (e.kind === "marcha") {
      suma += e.minutos;
      factor *= e.factor;
    }
  }
  return Math.max(config.reloj.marchaMin, Math.round((base + suma) * factor * run.marchaSiguiente));
}

/** Primer minuto posterior a `reloj` cuyo minuto del día es `minutoDelDia`. */
export function nextMinuteOfDay(reloj: number, minutoDelDia: number): number {
  const base = reloj - (reloj % DIA) + minutoDelDia;
  return base > reloj ? base : base + DIA;
}
