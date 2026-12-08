/**
 * Refuerzo diario de los rivales (P-03, DEC-097; ESP-013 §6). Regla aislada a propósito (Miki: «déjala aparte para
 * poder cambiarla u optimizarla después»): todos sus números están en `senda.json › rivales.refuerzoDiario` y todo su
 * código, aquí. Se SUMA al escalado del presupuesto por día (DEC-072, `stopBudget`), que no cambia.
 *
 * Solo actúa si la configuración trae `refuerzoDiario` (la pieza `p03` del conjunto de reglas está activa; si no,
 * `applySendaRuleset` lo retira) y `porDia` es mayor que 0.
 */
import type { RefuerzoDiarioDef, SendaConfig, TipoParada } from "@perfectday/content";
import { clockParts, effectiveConfig } from "./clock";
import type { RunState, SendaCtx } from "./types";

/** Factor del refuerzo en ese día (1 = sin refuerzo): crece desde el día 2 según `forma`, con tope `max`. */
export function dailyFactor(def: RefuerzoDiarioDef | undefined, dia: number): number {
  if (!def || def.porDia <= 0) return 1;
  const n = Math.max(0, Math.floor(dia) - 1);
  const f = def.forma === "compuesta" ? (1 + def.porDia) ** n : 1 + def.porDia * n;
  return Math.min(def.max, f);
}

/** Factor de vida de los rivales de una parada de ese tipo en ese día (1 si la regla no aplica a la vida o al tipo). */
export function rivalLifeFactor(config: SendaConfig, dia: number, tipo: TipoParada): number {
  const def = config.rivales.refuerzoDiario;
  if (!def || !def.aplicaA.includes("vida")) return 1;
  if (!(def.en as readonly string[]).includes(tipo)) return 1;
  return dailyFactor(def, dia);
}

/** PV máximos de una unidad rival con el refuerzo de vida: redondeo(PV × factor), nunca menos de 1. */
export const reinforcedPv = (pv: number, factor: number): number =>
  factor === 1 ? pv : Math.max(1, Math.round(pv * factor));

/** Lo que el día `dia` refuerza a los rivales, para enseñarlo (fracciones: 0,1 = +10 %). */
export interface RefuerzoDelDia {
  readonly dia: number;
  /** Aumento del presupuesto rival frente al día 1 (DEC-072). */
  readonly presupuesto: number;
  /** Aumento de la vida de las unidades rivales frente al día 1 (DEC-097); 0 si la regla está apagada. */
  readonly vida: number;
}

/**
 * Refuerzo de los rivales en el día `dia` de esta senda: el del presupuesto (DEC-072) y el de la vida (DEC-097), con
 * los números de la configuración efectiva. Es lo que anuncia el parte al cruzar un alba.
 */
export function dailyReinforcement(ctx: SendaCtx, run: RunState, dia: number): RefuerzoDelDia {
  return reinforcementOfDay(effectiveConfig(ctx, run.ascension), dia);
}

/** `dailyReinforcement` sobre una configuración ya efectiva. */
export function reinforcementOfDay(config: SendaConfig, dia: number): RefuerzoDelDia {
  const albas = Math.max(0, Math.floor(dia) - 1);
  const def = config.rivales.refuerzoDiario;
  return {
    dia,
    presupuesto: config.rivales.escaladoPorDia * albas,
    vida: def?.aplicaA.includes("vida") ? dailyFactor(def, dia) - 1 : 0,
  };
}

/** Día del reloj de la senda en ese tramo (1 = el primero). */
export const dayOf = (config: SendaConfig, reloj: number): number => clockParts(config, reloj).dia;
