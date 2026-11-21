/**
 * Duelo de luz (ESP-009 §6, BRIEF-S §4 y §5, R2): rejuega la batalla pendiente con otra luz, con el mismo rival y la
 * misma semilla, cambiando solo `pendiente.luz` (ESP-009 §3.3, regla 10). No pasa por applyAction ni por
 * resolveBattle: el `run` de entrada no cambia. DEC-059, DEC-071 (v2: en élites y jefes, día frente a noche).
 */
import type { Luz, TipoEnsenanza } from "@perfectday/content";
import { battleSetup, playBattle, resolveBattle } from "../battle";
import { applyAction, createRun, legalActions } from "../run";
import type { RunState, SendaCtx } from "../types";
import { cauto } from "./politicas";

/** Diferencia mínima de valor de luz (`lucesDe().diferencia`) para que una compañía entre en el duelo. */
export const DUELO_DIFERENCIA_MIN = 4;

/**
 * Luces con las que se rejuega una batalla en el duelo de luz (R2; ESP-010 §8.1, indicador 32): día y noche; si la luz
 * propia de la compañía es el crepúsculo, también el crepúsculo (su ventaja se mide frente a la media de día y noche).
 */
export const lucesDelDuelo = (propia: Luz): readonly Luz[] =>
  propia === "crepusculo" ? ["dia", "noche", "crepusculo"] : ["dia", "noche"];

/**
 * ¿Se juega el duelo de luz en la batalla pendiente? (R2, BRIEF-S §5, S2-03): en élites y jefes, en su primer asalto
 * (el duelo rejuega el asalto pendiente), no en la primera batalla de cada acto.
 */
export function hayDuelo(run: RunState): boolean {
  const p = run.pendiente;
  return run.fase === "batalla" && p?.fase === "batalla" && p.asalto === 1 && p.tipo !== "batalla";
}

export interface ResultadoDuelo {
  readonly luz: Luz;
  readonly ganada: boolean;
  readonly atascada: boolean;
}

/** Rejuega la batalla pendiente de `run` (fase "batalla") con cada luz. Fuera de esa fase devuelve []. */
export function dueloDeLuz(
  ctx: SendaCtx,
  run: RunState,
  luces: readonly Luz[],
  maxEvents?: number,
): readonly ResultadoDuelo[] {
  const p = run.pendiente;
  if (run.fase !== "batalla" || p?.fase !== "batalla") return [];
  return luces.map((luz) => {
    const conLuz: RunState = { ...run, pendiente: { ...p, luz } };
    const setup = battleSetup(ctx, conLuz);
    const partida = playBattle(ctx, setup, maxEvents !== undefined ? { maxEvents } : {});
    const s = partida.state;
    return {
      luz,
      ganada: s.status === "ended" && s.winner === "A",
      atascada: partida.atascada,
    };
  });
}

// ── Duelo de enseñanzas de rival (R3, BRIEF-S §6, S3-04 (a); ESP-012 §9, paso 8; ESP-010 §4.9) ──────────

/** Resultado de rejugar la batalla pendiente con una unidad que ha aprendido una enseñanza. */
export interface ResultadoDueloEnsenanza {
  readonly ganada: boolean;
  readonly atascada: boolean;
  /** PV que le quedan a la compañía al terminar, entre sus PV máximos en la batalla (0 si pierde). */
  readonly pvRestante: number;
}

/**
 * Rejuega la batalla pendiente de `run` (fase "batalla") con la unidad `unidad` habiendo aprendido `ensenanza` (en
 * lugar de las que tuviera), con el mismo rival y la misma semilla. Con `desplegadas`, solo esas unidades (por clave)
 * entran en la batalla. No pasa por applyAction: el `run` de entrada no cambia. null fuera de esa fase o si la unidad
 * no está.
 */
export function dueloDeEnsenanza(
  ctx: SendaCtx,
  run: RunState,
  unidad: string,
  ensenanza: { readonly tipo: TipoEnsenanza; readonly id: string },
  maxEvents?: number,
  desplegadas?: readonly string[],
): ResultadoDueloEnsenanza | null {
  const p = run.pendiente;
  if (run.fase !== "batalla" || p?.fase !== "batalla") return null;
  if (!run.compania.some((u) => u.key === unidad)) return null;
  const conEnsenanza: RunState = {
    ...run,
    compania: run.compania.map((u) => (u.key === unidad ? { ...u, ensenanzas: [ensenanza] } : u)),
    pendiente: desplegadas ? { ...p, desplegadas } : p,
  };
  const setup = battleSetup(ctx, conEnsenanza);
  const partida = playBattle(ctx, setup, maxEvents !== undefined ? { maxEvents } : {});
  const s = partida.state;
  const ganada = s.status === "ended" && s.winner === "A";
  const propias = Object.keys(setup.unidades).flatMap((id) => {
    const u = s.units[id];
    return u ? [u] : [];
  });
  const max = propias.reduce((n, u) => n + u.maxPv, 0);
  const quedan = propias.reduce((n, u) => n + (u.alive ? Math.max(0, u.maxPv - u.damage) : 0), 0);
  return { ganada, atascada: partida.atascada, pvRestante: ganada && max > 0 ? quedan / max : 0 };
}

/** Rendimiento de una pieza en los duelos de enseñanzas (base del catálogo o enseñanza de rival). */
export interface RendimientoEnsenanza {
  readonly tipo: TipoEnsenanza;
  readonly id: string;
  /** ¿Es una candidata de `rivales.ensenables`? (si no, una enseñanza base de su tipo). */
  readonly deRival: boolean;
  /** Unidad de La Guardia que la aprende (unitId). */
  readonly unidad: string;
  readonly partidas: number;
  readonly ganadas: number;
  readonly pctGanadas: number;
  /** Media de los PV que le quedan a la compañía (0 en las derrotas), en puntos de 0 a 100. */
  readonly puntos: number;
}

/** Unidad de La Guardia que aprende cada tipo en el duelo: el soldado las armas y los apoyos; la sanadora, los hechizos. */
export const UNIDAD_DEL_DUELO: Readonly<Record<TipoEnsenanza, string>> = {
  arma: "unit.soldier",
  hechizo: "unit.healer",
  apoyo: "unit.soldier",
};

/**
 * Unidades que entran en el duelo de cada tipo, para que la enseñanza pese: el soldado solo con un arma; el soldado y
 * la sanadora con un hechizo (los de curar necesitan a quién curar); las tres con un apoyo (cubre a las vecinas).
 */
export const DESPLEGADAS_DEL_DUELO: Readonly<Record<TipoEnsenanza, readonly string[]>> = {
  arma: ["unit.soldier"],
  hechizo: ["unit.soldier", "unit.healer"],
  apoyo: ["unit.soldier", "unit.lancer", "unit.healer"],
};

/**
 * Senda de La Guardia (ascensión 0, modo por defecto) en la primera batalla de su primera parada, con las plazas
 * iniciales llenas por las primeras unidades. null si no se llega (no ocurre con los datos reales).
 */
export function primeraBatallaDeLaGuardia(ctx: SendaCtx, seed: number): RunState | null {
  const c = createRun(ctx, { seed, companyId: "guardia" });
  if (!c.ok) return null;
  let run = c.run;
  const parada = legalActions(ctx, run).find((a) => a.type === "elegirParada");
  if (!parada) return null;
  const r1 = applyAction(ctx, run, parada);
  if (!r1.ok) return null;
  run = r1.run;
  const unidades = run.compania.slice(0, run.plazas).map((u) => u.key);
  const r2 = applyAction(ctx, run, { type: "desplegar", unidades });
  return r2.ok && r2.run.fase === "batalla" ? r2.run : null;
}

/**
 * Senda de La Guardia jugada por «cauto» hasta el primer asalto de su primera élite o jefe (`hayDuelo`), donde una
 * enseñanza pesa más que en la primera batalla, que se gana casi siempre. null si la senda termina antes.
 */
export function primeraEliteDeLaGuardia(ctx: SendaCtx, seed: number): RunState | null {
  const c = createRun(ctx, { seed, companyId: "guardia" });
  if (!c.ok) return null;
  let run = c.run;
  for (let n = 0; n < 2000 && run.fase !== "fin"; n++) {
    if (run.fase === "batalla") {
      if (hayDuelo(run)) return run;
      const r = resolveBattle(ctx, run, playBattle(ctx, battleSetup(ctx, run)));
      if (!r.ok) return null;
      run = r.run;
      continue;
    }
    const r = applyAction(ctx, run, cauto(ctx, run, legalActions(ctx, run)));
    if (!r.ok) return null;
    run = r.run;
  }
  return null;
}

/**
 * Duelos de enseñanzas de rival (S3-04 (a)): con cada semilla, la primera élite o jefe de La Guardia jugada por
 * «cauto» (`primeraEliteDeLaGuardia`) se rejuega con cada pieza enseñada a su unidad del duelo (UNIDAD_DEL_DUELO), si
 * sigue viva: las enseñanzas base de su tipo (las del catálogo que esa unidad no lleva ya) y las candidatas de
 * `rivales.ensenables`. Mismo rival y misma semilla en todas.
 */
export function duelosDeEnsenanzas(
  ctx: SendaCtx,
  semillas: readonly number[],
  maxEvents?: number,
): readonly RendimientoEnsenanza[] {
  const piezas: { tipo: TipoEnsenanza; id: string; deRival: boolean }[] = [];
  const base: Readonly<Record<TipoEnsenanza, Readonly<Record<string, unknown>>>> = {
    arma: ctx.catalog.weapons,
    hechizo: ctx.catalog.spells,
    apoyo: ctx.catalog.supports,
  };
  for (const tipo of ["arma", "hechizo", "apoyo"] as const) {
    const def = ctx.catalog.units[UNIDAD_DEL_DUELO[tipo]];
    const lleva = new Set([...(def?.actions ?? []), ...(def?.supportId ? [def.supportId] : [])]);
    for (const id of Object.keys(base[tipo]).sort())
      if (!lleva.has(id)) piezas.push({ tipo, id, deRival: false });
    for (const e of ctx.config.rivales.ensenables)
      if (e.tipo === tipo) piezas.push({ tipo, id: e.id, deRival: true });
  }
  const acc = piezas.map(() => ({ partidas: 0, ganadas: 0, pv: 0 }));
  for (const seed of semillas) {
    const run = primeraEliteDeLaGuardia(ctx, seed);
    if (!run) continue;
    piezas.forEach((pz, i) => {
      const u = run.compania.find((x) => x.unitId === UNIDAD_DEL_DUELO[pz.tipo]);
      const desplegadas = DESPLEGADAS_DEL_DUELO[pz.tipo].map(
        (id) => run.compania.find((x) => x.unitId === id)?.key,
      );
      const todas = desplegadas.every((k) => k !== undefined);
      const r =
        u && todas
          ? dueloDeEnsenanza(ctx, run, u.key, pz, maxEvents, desplegadas as string[])
          : null;
      const a = acc[i];
      if (!r || !a) return;
      a.partidas += 1;
      a.ganadas += r.ganada ? 1 : 0;
      a.pv += r.pvRestante;
    });
  }
  return piezas.map((pz, i) => {
    const a = acc[i] ?? { partidas: 0, ganadas: 0, pv: 0 };
    const pct = (x: number) => (a.partidas > 0 ? Math.round((1000 * x) / a.partidas) / 10 : 0);
    return {
      ...pz,
      unidad: UNIDAD_DEL_DUELO[pz.tipo],
      partidas: a.partidas,
      ganadas: a.ganadas,
      pctGanadas: pct(a.ganadas),
      puntos: pct(a.pv),
    };
  });
}

/**
 * Lista final de enseñables (S3-04 (a); ESP-010 §4.9): entra cada candidata cuyos puntos queden entre los de la
 * enseñanza base más floja y la más fuerte de su tipo (ambos incluidos); las que quedan por encima o por debajo, no.
 */
export function veredictoEnsenables(
  rendimientos: readonly RendimientoEnsenanza[],
): readonly (RendimientoEnsenanza & {
  readonly min: number;
  readonly max: number;
  readonly entra: boolean;
})[] {
  return rendimientos
    .filter((r) => r.deRival)
    .map((r) => {
      const base = rendimientos.filter((x) => !x.deRival && x.tipo === r.tipo).map((x) => x.puntos);
      const min = base.length > 0 ? Math.min(...base) : -Infinity;
      const max = base.length > 0 ? Math.max(...base) : Infinity;
      return { ...r, min, max, entra: r.puntos >= min && r.puntos <= max };
    });
}
