/**
 * Límite de curaciones por acto (DEC-124, ola 7; definición PROVISIONAL, pendiente del visto bueno de Miki). Qué
 * cuenta como curación lo dice `senda.json › curaciones.cuentan`: "campamento" (la parada de campamento, que el
 * generador limita por camino), "descanso" (alto o acampada al raso) y "botin.<id>" (una opción de botín, como
 * «Vendas»). La cura del mercado, la del jefe y la de los encuentros no cuentan. Sin `curaciones`, no hay límite.
 *
 * Las curaciones que no son paradas (botín, descanso) se reservan sitio: solo se ofrecen si las ya usadas en el acto
 * más los campamentos que aún puede encontrar el camino más cargado siguen por debajo de `maxPorActo`. Así el
 * límite se cumple en cualquier camino, sin depender de la suerte.
 */
import type { CuracionesDef } from "@perfectday/content";
import { effectiveConfig } from "./clock";
import type { Parada, RunState, SendaCtx } from "./types";

/** Clave de una curación: "campamento", "descanso" o "botin.<id>". */
export type ClaveCuracion = "campamento" | "descanso" | `botin.${string}`;

/** Definición del límite vigente para la senda; undefined si no hay límite. */
export function healLimit(ctx: SendaCtx, run: RunState): CuracionesDef | undefined {
  return effectiveConfig(ctx, run.ascension).curaciones;
}

/** ¿Cuenta esa curación para el límite? */
export function healCounts(ctx: SendaCtx, run: RunState, clave: ClaveCuracion): boolean {
  return healLimit(ctx, run)?.cuentan.includes(clave) ?? false;
}

/** Curaciones que cuentan ya usadas en el acto en curso (0 en una senda guardada antes del límite). */
export const healsUsed = (run: RunState): number => run.curacionesActo ?? 0;

/** Paradas a las que se puede ir ahora (o la primera etapa del acto siguiente tras un jefe). */
function nextStops(run: RunState): Parada[] {
  const actualId = run.visitadas[run.visitadas.length - 1];
  const actual = actualId ? run.paradas[actualId] : undefined;
  const todas = Object.values(run.paradas);
  if (!actual) return todas.filter((p) => p.acto === 1 && p.etapa === 1);
  if (actual.tipo === "jefe")
    return todas.filter((p) => p.acto === actual.acto + 1 && p.etapa === 1);
  return actual.siguientes.flatMap((c) => (run.paradas[c.a] ? [run.paradas[c.a] as Parada] : []));
}

/** Máximo de campamentos que aún puede encontrar algún camino desde aquí hasta el jefe del acto. */
export function campsAhead(run: RunState): number {
  const memo = new Map<string, number>();
  const ahead = (p: Parada): number => {
    const m = memo.get(p.id);
    if (m !== undefined) return m;
    const sig = p.siguientes.flatMap((c) => (run.paradas[c.a] ? [run.paradas[c.a] as Parada] : []));
    const v = (p.tipo === "campamento" ? 1 : 0) + Math.max(0, ...sig.map(ahead));
    memo.set(p.id, v);
    return v;
  };
  return Math.max(0, ...nextStops(run).map(ahead));
}

/**
 * ¿Se puede usar ahora una curación que no es parada (botín o descanso) sin pasarse del límite del acto en ningún
 * camino? Sin límite, o si esa curación no cuenta, siempre.
 */
export function healAllowed(ctx: SendaCtx, run: RunState, clave: ClaveCuracion): boolean {
  const def = healLimit(ctx, run);
  if (!def || !def.cuentan.includes(clave)) return true;
  const reserva = def.cuentan.includes("campamento") ? campsAhead(run) : 0;
  return healsUsed(run) + reserva < def.maxPorActo;
}

/** Anota una curación usada si cuenta. */
export function countHeal(ctx: SendaCtx, run: RunState, clave: ClaveCuracion): RunState {
  return healCounts(ctx, run, clave) ? { ...run, curacionesActo: healsUsed(run) + 1 } : run;
}
