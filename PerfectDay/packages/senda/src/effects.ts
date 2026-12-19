/**
 * Vocabulario cerrado de efectos (ESP-009 §3.1, reglas 1 a 9 de los efectos): disponibilidad de las opciones,
 * sorteos visibles y ocultos, y aplicación. Reliquias, pactos, maldiciones, aflicciones, cicatrices, reclutas y
 * enseñanzas. DEC-057, DEC-058, DEC-061, DEC-066 (experiencia), DEC-080 (`soloModo`).
 */
import type { ClaseReliquia, Efecto, Tier, TipoEnsenanza, UnidadRef } from "@perfectday/content";
import { createRng, rollRankAttrs } from "@perfectday/rules-core";
import { unitMaxPv } from "./attrs";
import { companyCatalog, rivalCatalog } from "./catalog";
import { effectiveConfig } from "./clock";
import {
  addExperiencia,
  addProvisiones,
  addScar,
  advanceClock,
  byKey,
  clampAll,
  healFraction,
  sinExperiencia,
  unitOf,
  updateUnit,
} from "./core";
import { pick, rngFor, subSeed } from "./rng";
import type {
  OpcionPendiente,
  RivalPendiente,
  RunEvent,
  RunState,
  RunUnit,
  SendaCtx,
} from "./types";

// ── Reliquias, pactos y maldiciones ─────────────────────────────────────────────────────────────

export const relicClass = (ctx: SendaCtx, run: RunState, id: string): ClaseReliquia | undefined =>
  effectiveConfig(ctx, run.ascension).reliquias.lista.find((r) => r.id === id)?.clase;

/**
 * Ids que aún se pueden conseguir de una clase: reliquias y pactos no conseguidos; maldiciones que no se llevan.
 * Solo las del modo de la senda (`soloModo`, DEC-080).
 */
export function availableRelics(ctx: SendaCtx, run: RunState, clase: ClaseReliquia): string[] {
  const modo = run.muertePermanente ? "permanente" : "clasico";
  return effectiveConfig(ctx, run.ascension)
    .reliquias.lista.filter(
      (r) =>
        r.clase === clase &&
        !run.reliquias.includes(r.id) &&
        (r.soloModo === undefined || r.soloModo === modo),
    )
    .map((r) => r.id);
}

/**
 * Sorteo y mercado por Tier (DEC-141): ids de una clase y de esos Tier que aún se pueden conseguir. Excluye las de
 * `encargo` (solo se consiguen por encargo), las que la compañía ya tiene y las de otra clase.
 */
export function relicPool(
  ctx: SendaCtx,
  run: RunState,
  filtro: { readonly clase: ClaseReliquia; readonly tiers: readonly Tier[] },
): string[] {
  const libres = new Set(availableRelics(ctx, run, filtro.clase));
  return effectiveConfig(ctx, run.ascension)
    .reliquias.lista.filter(
      (r) => libres.has(r.id) && r.encargo !== true && filtro.tiers.includes(r.tier),
    )
    .map((r) => r.id);
}

/** Tier que entran en el mercado y en los sorteos «al azar» (DEC-141): A y S solo por encargo o botín fijado. */
export const TIERS_SORTEO: readonly Tier[] = ["C", "B"];
/** Todos los Tier: las maldiciones al azar no se filtran por Tier, solo por encargo (DEC-148). */
const TIERS_TODOS: readonly Tier[] = ["C", "B", "A", "S"];

export const curses = (ctx: SendaCtx, run: RunState): string[] =>
  run.reliquias.filter((id) => relicClass(ctx, run, id) === "maldicion");

/** Consigue una reliquia, pacto o maldición. Una maldición de más sustituye a la más antigua (regla 7). */
export function gainRelic(ctx: SendaCtx, run: RunState, id: string, ev: RunEvent[]): RunState {
  const clase = relicClass(ctx, run, id);
  if (!clase || run.reliquias.includes(id)) return run;
  let r = run;
  if (clase === "maldicion") {
    const max = effectiveConfig(ctx, run.ascension).reliquias.maxMaldiciones;
    const actuales = curses(ctx, r);
    if (actuales.length >= max && actuales[0] !== undefined) {
      r = loseRelic(ctx, r, actuales[0], "sustituida", ev);
    }
  }
  ev.push({ tipo: "reliquiaObtenida", reliquiaId: id, clase });
  r = { ...r, reliquias: [...r.reliquias, id] };
  return clampAll(ctx, r, ev);
}

export function loseRelic(
  ctx: SendaCtx,
  run: RunState,
  id: string,
  causa: Extract<RunEvent, { tipo: "reliquiaPerdida" }>["causa"],
  ev: RunEvent[],
): RunState {
  if (!run.reliquias.includes(id)) return run;
  ev.push({ tipo: "reliquiaPerdida", reliquiaId: id, causa });
  return clampAll(ctx, { ...run, reliquias: run.reliquias.filter((x) => x !== id) }, ev);
}

// ── Aflicciones y cicatrices ────────────────────────────────────────────────────────────────────

/** Pone una aflicción. «Poner» que no cabe no hace nada: hueco lleno o aflicción repetida (regla 7). */
export function giveAffliction(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  id: string,
  ev: RunEvent[],
): RunState {
  const config = effectiveConfig(ctx, run.ascension);
  const u = unitOf(run, key);
  const def = config.aflicciones.lista.find((a) => a.id === id);
  if (!u || !def) return run;
  if (u.aflicciones.length >= config.aflicciones.maxPorUnidad) return run;
  if (u.aflicciones.some((a) => a.id === id)) return run;
  ev.push({ tipo: "afliccionRecibida", unidad: key, afliccionId: id, restantes: def.duracion });
  const r = updateUnit(run, key, (x) => ({
    ...x,
    aflicciones: [...x.aflicciones, { id, restantes: def.duracion }],
  }));
  return clampAll(ctx, r, ev);
}

/** Quita una aflicción concreta o, sin `id`, la más antigua. */
export function removeAffliction(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  id: string | undefined,
  causa: Extract<RunEvent, { tipo: "afliccionPasada" }>["causa"],
  ev: RunEvent[],
): RunState {
  const u = unitOf(run, key);
  const quitada = id === undefined ? u?.aflicciones[0] : u?.aflicciones.find((a) => a.id === id);
  if (!u || !quitada) return run;
  ev.push({ tipo: "afliccionPasada", unidad: key, afliccionId: quitada.id, causa });
  const idx = u.aflicciones.indexOf(quitada);
  const r = updateUnit(run, key, (x) => ({
    ...x,
    aflicciones: x.aflicciones.filter((_, i) => i !== idx),
  }));
  return clampAll(ctx, r, ev);
}

/** Quita la cicatriz más antigua de la unidad y devuelve su punto si tenía efecto. */
export function removeScar(ctx: SendaCtx, run: RunState, key: string, ev: RunEvent[]): RunState {
  const u = unitOf(run, key);
  const c = u?.cicatrices[0];
  if (!u || !c) return run;
  const def = effectiveConfig(ctx, run.ascension).caidas.cicatrices.find((x) => x.id === c.id);
  ev.push({ tipo: "cicatrizQuitada", unidad: key, cicatrizId: c.id });
  const attr = c.attr;
  return updateUnit(run, key, (x) => ({
    ...x,
    attrs: attr === null || !def ? x.attrs : { ...x.attrs, [attr]: x.attrs[attr] - def.delta },
    cicatrices: x.cicatrices.slice(1),
  }));
}

// ── Enseñanzas (ESP-008 §6.5, DEC-057) ──────────────────────────────────────────────────────────

export const TIPOS_ENSENANZA: readonly TipoEnsenanza[] = ["arma", "hechizo", "apoyo"];

/** Enseñanza de rival (ESP-012 §4.4, regla 13): la entrada de `rivales.ensenables` con ese id, o undefined. */
export function rivalTeaching(
  ctx: SendaCtx,
  run: RunState,
  id: string,
): { readonly id: string; readonly tipo: TipoEnsenanza; readonly recargo: number } | undefined {
  return effectiveConfig(ctx, run.ascension).rivales.ensenables.find((e) => e.id === id);
}

/** Pieza enseñable que llevaba una unidad rival de una parada, con la unidad que la llevaba. */
export interface EnsenanzaDeRival {
  readonly id: string;
  readonly tipo: TipoEnsenanza;
  /** Id de la unidad rival que la llevaba (la primera, en orden de asalto y de unidad). */
  readonly portador: string;
}

/**
 * Enseñanzas de rival de una parada (ESP-012 §4.4, regla 13): los ids de `rivales.ensenables` que lleva alguna unidad
 * de cualquiera de sus asaltos (armas y hechizos de sus acciones y su apoyo, en `rivalCatalog`), sin repetir y en
 * orden de aparición. «Sentencia» no se enseña nunca.
 */
export function rivalTeachings(
  ctx: SendaCtx,
  run: RunState,
  rival: Pick<RivalPendiente, "asaltos">,
): EnsenanzaDeRival[] {
  const config = effectiveConfig(ctx, run.ascension);
  const cat = rivalCatalog(ctx);
  const out: EnsenanzaDeRival[] = [];
  for (const a of rival.asaltos) {
    for (const u of a.units) {
      const def = cat.units[u.unitId];
      if (!def) continue;
      const piezas = [...def.actions, ...(def.supportId !== undefined ? [def.supportId] : [])];
      for (const id of piezas) {
        if (id === config.rivales.sentencia.spellId || out.some((x) => x.id === id)) continue;
        const e = config.rivales.ensenables.find((x) => x.id === id);
        if (e) out.push({ id, tipo: e.tipo, portador: u.unitId });
      }
    }
  }
  return out;
}

/** Tipo de una enseñanza por su id: del catálogo, de `ensenanzas.deLuz` o de `rivales.ensenables`; undefined si no existe. */
export function teachingType(ctx: SendaCtx, run: RunState, id: string): TipoEnsenanza | undefined {
  const luz = effectiveConfig(ctx, run.ascension).ensenanzas.deLuz.find((d) => d.id === id);
  if (luz) return luz.tipo;
  const deRival = rivalTeaching(ctx, run, id);
  if (deRival) return deRival.tipo;
  if (ctx.catalog.weapons[id]) return "arma";
  if (ctx.catalog.spells[id]) return "hechizo";
  if (ctx.catalog.supports[id]) return "apoyo";
  return undefined;
}

/** Nombre visible de una enseñanza. */
export function teachingName(ctx: SendaCtx, run: RunState, id: string): string {
  const luz = effectiveConfig(ctx, run.ascension).ensenanzas.deLuz.find((d) => d.id === id);
  const cat = rivalTeaching(ctx, run, id) ? rivalCatalog(ctx) : ctx.catalog;
  return (
    luz?.name ??
    cat.weapons[id]?.name ??
    cat.spells[id]?.name ??
    cat.supports[id]?.name ??
    ctx.catalog.weapons[id]?.name ??
    ctx.catalog.spells[id]?.name ??
    ctx.catalog.supports[id]?.name ??
    id
  );
}

/** Enseñanzas de un tipo entre las que se sortea un id "azar": las del catálogo y las de luz, por id. */
export function teachingPool(ctx: SendaCtx, run: RunState, tipo: TipoEnsenanza): string[] {
  const cat =
    tipo === "arma"
      ? ctx.catalog.weapons
      : tipo === "hechizo"
        ? ctx.catalog.spells
        : ctx.catalog.supports;
  const luz = effectiveConfig(ctx, run.ascension)
    .ensenanzas.deLuz.filter((d) => d.tipo === tipo)
    .map((d) => d.id);
  return [...Object.keys(cat), ...luz].sort();
}

/** Acciones (armas y hechizos) que tiene una unidad: las de su unidad del catálogo más las enseñadas. */
export function actionCount(ctx: SendaCtx, u: RunUnit): number {
  const base = ctx.catalog.units[u.unitId]?.actions.length ?? 0;
  return base + u.ensenanzas.filter((e) => e.tipo !== "apoyo").length;
}

/** ACCIONES_MAXIMAS si la unidad no puede aprender una enseñanza de ese tipo; el apoyo siempre cabe (sustituye). */
export function teachBlock(
  ctx: SendaCtx,
  run: RunState,
  u: RunUnit,
  tipo: TipoEnsenanza | "azar",
): string | null {
  if (tipo !== "arma" && tipo !== "hechizo") return null;
  const max = effectiveConfig(ctx, run.ascension).ensenanzas.accionesMax;
  return actionCount(ctx, u) >= max ? "ACCIONES_MAXIMAS" : null;
}

/** Motivo por el que la unidad no puede recibir las enseñanzas directas de unos efectos, o null. */
export function teachingsBlock(
  ctx: SendaCtx,
  run: RunState,
  efectos: readonly Efecto[],
  u: RunUnit,
): string | null {
  for (const e of efectos) {
    if (e.kind === "ensenanza" && teachBlock(ctx, run, u, e.tipo)) return "ACCIONES_MAXIMAS";
  }
  return null;
}

/** Enseña a una unidad (ESP-008 §6.5): un apoyo nuevo sustituye al anterior; sin hueco de acción, no hace nada. */
export function teach(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  tipo: TipoEnsenanza,
  id: string,
  origen: Extract<RunEvent, { tipo: "ensenanzaAprendida" }>["origen"],
  ev: RunEvent[],
): RunState {
  const u = unitOf(run, key);
  if (!u || teachBlock(ctx, run, u, tipo) !== null) return run;
  ev.push({ tipo: "ensenanzaAprendida", unidad: key, tipoEnsenanza: tipo, id, origen });
  return updateUnit(run, key, (x) => ({
    ...x,
    ensenanzas: [
      ...x.ensenanzas.filter((e) => tipo !== "apoyo" || e.tipo !== "apoyo"),
      { tipo, id },
    ],
  }));
}

/** Resuelve los "azar" de una enseñanza (tipo e id) con un generador. */
export function resolveTeaching(
  ctx: SendaCtx,
  run: RunState,
  e: Extract<Efecto, { kind: "ensenanza" }>,
  rand: () => number,
): { readonly tipo: TipoEnsenanza; readonly id: string } | null {
  if (e.id !== "azar") {
    const tipo = teachingType(ctx, run, e.id);
    return tipo ? { tipo, id: e.id } : null;
  }
  const tipo = e.tipo === "azar" ? pick(TIPOS_ENSENANZA, rand) : e.tipo;
  const pool = teachingPool(ctx, run, tipo);
  return pool.length > 0 ? { tipo, id: pick(pool, rand) } : null;
}

// ── Reclutas ────────────────────────────────────────────────────────────────────────────────────

const classOf = (ctx: SendaCtx, unitId: string) => ctx.catalog.units[unitId]?.classId;

/** COMPANIA_LLENA o LIMITE_DE_CLASE si no cabe una unidad más de ese id ("azar": solo el tope de la compañía). */
export function recruitBlock(ctx: SendaCtx, run: RunState, unitId: string): string | null {
  const c = effectiveConfig(ctx, run.ascension).compania;
  if (run.compania.length >= c.max) return "COMPANIA_LLENA";
  if (unitId !== "azar") {
    const cls = classOf(ctx, unitId);
    if (run.compania.filter((u) => classOf(ctx, u.unitId) === cls).length >= c.maxPorClase) {
      return "LIMITE_DE_CLASE";
    }
  }
  return null;
}

/** Une una unidad a la compañía con su key, nombre, atributos y PV al máximo (ESP-009 §4.2). */
export function recruit(
  ctx: SendaCtx,
  run: RunState,
  ref: UnidadRef,
  cicatrices: number,
  rand: () => number,
  lugar: string,
  ev: RunEvent[],
): RunState {
  const config = effectiveConfig(ctx, run.ascension);
  let unitId = ref.unitId;
  if (unitId === "azar") {
    const libres = Object.keys(ctx.catalog.units)
      .sort()
      .filter((id) => recruitBlock(ctx, run, id) === null);
    if (libres.length === 0) return run;
    unitId = pick(libres, rand);
  }
  if (recruitBlock(ctx, run, unitId) !== null || !ctx.catalog.units[unitId]) return run;
  const key = `u${run.unidadesCreadas + 1}`;
  const usados = new Set([...run.compania, ...run.muertas].map((u) => u.nombre));
  const nombres = config.nombres;
  let n = Math.floor(rngFor(run.seed, "nombre", key)() * nombres.length) % nombres.length;
  for (let k = 0; k < nombres.length && usados.has(nombres[n] ?? ""); k++) {
    n = (n + 1) % nombres.length;
  }
  // DEC-083: la VIT de partida sale del catálogo de la compañía (supervivencia solo en La Senda).
  const attrs = rollRankAttrs(
    companyCatalog(ctx, run.ascension),
    unitId,
    ref.rank,
    createRng(subSeed(run.seed, "atributos", key)),
  ).attrs;
  const unit: RunUnit = {
    key,
    unitId,
    nombre: nombres[n] ?? key,
    rank: ref.rank,
    attrs,
    pv: 1,
    experiencia: 0,
    cicatrices: [],
    aflicciones: [],
    ensenanzas: [],
    historial: { batallas: 0, bajas: 0, masValiosa: 0, caidas: 0 },
  };
  let r: RunState = {
    ...run,
    compania: [...run.compania, unit],
    unidadesCreadas: run.unidadesCreadas + 1,
  };
  ev.push({ tipo: "unidadReclutada", unidad: key, unitId, rank: ref.rank });
  for (let k = 0; k < cicatrices; k++) r = addScar(ctx, r, key, `${lugar}:${k}`, ev);
  return updateUnit(r, key, (x) => ({ ...x, pv: unitMaxPv(ctx, r, key) }));
}

// ── Opciones ────────────────────────────────────────────────────────────────────────────────────

/** Todos los efectos de una lista, incluidos los de dentro de un `azar`. */
export const flatEffects = (efectos: readonly Efecto[]): Efecto[] =>
  efectos.flatMap((e) =>
    e.kind === "azar" ? [e, ...flatEffects(e.si), ...flatEffects(e.no)] : [e],
  );

/** ¿El efecto se aplica a la unidad elegida? La enseñanza siempre es para la unidad que se elige (ESP-008 §8.2). */
export const toChosen = (e: Efecto): boolean =>
  e.kind === "ensenanza" || ("a" in e && e.a === "elegida");

const isRemoval = (e: Efecto): boolean =>
  (e.kind === "cicatriz" || e.kind === "afliccion" || e.kind === "maldicion") &&
  e.accion === "quitar";

/** ¿Hay algo que quitar para un efecto «quitar»? Con `u`, en esa unidad. */
function canRemove(ctx: SendaCtx, run: RunState, e: Efecto, u?: RunUnit): boolean {
  const units = u ? [u] : run.compania;
  if (e.kind === "cicatriz") return units.some((x) => x.cicatrices.length > 0);
  if (e.kind === "afliccion") return units.some((x) => x.aflicciones.length > 0);
  if (e.kind === "maldicion") return curses(ctx, run).length > 0;
  return true;
}

/** ¿Todos los efectos de la opción (sin contar `reloj`) son de quitar? */
const onlyRemovals = (efectos: readonly Efecto[]): boolean => {
  const xs = efectos.filter((e) => e.kind !== "reloj");
  return xs.length > 0 && xs.every(isRemoval);
};

/**
 * Unidades válidas como `unidad` de unos efectos (las que no se rechazarían con OBJETIVO_INVALIDO). En el botín, la
 * experiencia solo va a las que participaron en la batalla recién ganada (ESP-012 §4.4, regla 5).
 */
export function targetsFor(ctx: SendaCtx, run: RunState, efectos: readonly Efecto[]): RunUnit[] {
  const solo = onlyRemovals(efectos);
  const p = run.pendiente;
  const participantes = p?.fase === "botin" ? p.participantes : null;
  return [...run.compania].sort(byKey).filter((u) =>
    flatEffects(efectos).every((e) => {
      if (!toChosen(e)) return true;
      if (e.kind === "ensenanza")
        return !efectos.includes(e) || teachBlock(ctx, run, u, e.tipo) === null;
      if (e.kind === "experiencia")
        return !sinExperiencia(ctx, run, u) && (participantes?.includes(u.key) ?? true);
      if (isRemoval(e) && solo) return canRemove(ctx, run, e, u);
      return true;
    }),
  );
}

/** Motivo por el que una opción no está disponible, o null (ESP-009 §3.1, regla 5). */
export function optionBlock(
  ctx: SendaCtx,
  run: RunState,
  efectos: readonly Efecto[],
  provisiones: number,
): string | null {
  const todos = flatEffects(efectos);
  if (run.provisiones < provisiones) return "PROVISIONES_INSUFICIENTES";
  for (const e of efectos) {
    if (e.kind === "reclutar") {
      const b = recruitBlock(ctx, run, e.unidad.unitId);
      if (b) return b;
    }
    if (e.kind === "reliquia" || e.kind === "pacto") {
      const clase = e.kind === "reliquia" ? "reliquia" : "pacto";
      const libres = availableRelics(ctx, run, clase);
      const sorteo = relicPool(ctx, run, { clase, tiers: TIERS_SORTEO }); // DEC-141
      if (e.id === "azar" ? sorteo.length === 0 : !libres.includes(e.id)) return "SIN_RELIQUIAS";
    }
  }
  if (onlyRemovals(efectos) && !efectos.some((e) => isRemoval(e) && canRemove(ctx, run, e))) {
    return "OBJETIVO_INVALIDO";
  }
  if (todos.some(toChosen) && targetsFor(ctx, run, efectos).length === 0) {
    const sinHueco = run.compania.some((u) => teachingsBlock(ctx, run, efectos, u) !== null);
    return sinHueco ? "ACCIONES_MAXIMAS" : "OBJETIVO_INVALIDO";
  }
  return null;
}

export function buildOption(
  ctx: SendaCtx,
  run: RunState,
  id: string,
  texto: string,
  efectos: readonly Efecto[],
  provisiones = 0,
  descripcion = "",
): OpcionPendiente {
  const tramos = efectos.reduce((s, e) => s + (e.kind === "reloj" ? e.tramos : 0), 0);
  const pideUnidad = flatEffects(efectos).some(toChosen);
  const motivo = optionBlock(ctx, run, efectos, provisiones);
  return {
    id,
    texto,
    descripcion,
    coste: { provisiones, tramos },
    efectos,
    pideUnidad,
    disponible: motivo === null,
    motivo,
  };
}

/** Siempre hay salida (regla 6): sin ninguna opción disponible se añade «Seguir el camino». */
export function withExit(
  ctx: SendaCtx,
  run: RunState,
  opciones: OpcionPendiente[],
): OpcionPendiente[] {
  if (opciones.some((o) => o.disponible)) return opciones;
  return [...opciones, buildOption(ctx, run, "seguir", "Seguir el camino", [])];
}

/** Sorteos visibles (regla 2): los ids "azar" directos de reliquia, pacto, maldición y enseñanza se resuelven al ofrecer. */
export function resolveVisible(
  ctx: SendaCtx,
  run: RunState,
  efectos: readonly Efecto[],
  rand: () => number,
): Efecto[] {
  return efectos.map((e): Efecto => {
    if ((e.kind === "reliquia" || e.kind === "pacto") && e.id === "azar") {
      const libres = relicPool(ctx, run, {
        clase: e.kind === "reliquia" ? "reliquia" : "pacto",
        tiers: TIERS_SORTEO,
      }); // DEC-141
      return libres.length > 0 ? { ...e, id: pick(libres, rand) } : e;
    }
    if (e.kind === "maldicion" && e.accion === "poner" && e.id === "azar") {
      const libres = relicPool(ctx, run, { clase: "maldicion", tiers: TIERS_TODOS }); // DEC-148
      return libres.length > 0 ? { ...e, id: pick(libres, rand) } : e;
    }
    if (e.kind === "ensenanza" && (e.id === "azar" || e.tipo === "azar")) {
      const t = resolveTeaching(ctx, run, e, rand);
      return t ? { kind: "ensenanza", tipo: t.tipo, id: t.id } : e;
    }
    return e;
  });
}

// ── Aplicación ──────────────────────────────────────────────────────────────────────────────────

export interface EffectOpts {
  readonly lugar: string; // paradaId o "mal:" + origen
  readonly opcionId: string;
  readonly causa: "botin" | "encuentro" | "malEncuentro";
  readonly unidad?: string | undefined;
  readonly unidadAzar?: string | null;
}

/** Aplica los efectos de una opción. Devuelve además si el descanso en curso no debe curar. */
export function applyEffects(
  ctx: SendaCtx,
  run: RunState,
  efectos: readonly Efecto[],
  o: EffectOpts,
  ev: RunEvent[],
): { readonly run: RunState; readonly sinCura: boolean } {
  const config = effectiveConfig(ctx, run.ascension);
  let r = run;
  let sinCura = false;
  const causaExp = o.causa === "botin" ? "botin" : "encuentro";
  const causaProv = o.causa;
  const causaReloj = o.causa === "malEncuentro" ? "malEncuentro" : "encuentro";
  const apply = (lista: readonly Efecto[], prefijo: string) => {
    lista.forEach((e, i) => {
      const idx: string | number = prefijo === "" ? i : `${prefijo}.${i}`;
      const rand = rngFor(r.seed, "efecto", o.lugar, o.opcionId, idx);
      const targets = (
        a: "todas" | "elegida" | "azar",
        sirve: (u: RunUnit) => boolean = () => true,
      ) => {
        const units = [...r.compania].sort(byKey);
        if (a === "todas") return units.filter(sirve).map((u) => u.key);
        if (a === "elegida") {
          const u = o.unidad ? unitOf(r, o.unidad) : undefined;
          return u && sirve(u) ? [u.key] : [];
        }
        if (o.unidadAzar) {
          const u = unitOf(r, o.unidadAzar);
          return u && sirve(u) ? [u.key] : [];
        }
        const cands = units.filter(sirve);
        return cands.length > 0 ? [pick(cands, rand).key] : [];
      };
      switch (e.kind) {
        case "provisiones":
          r = addProvisiones(r, e.cantidad, causaProv, ev);
          break;
        case "reloj":
          r = advanceClock(ctx, r, e.tramos, causaReloj, ev);
          break;
        case "curar":
          for (const k of targets(e.a)) r = healFraction(ctx, r, k, e.fraccion, "cura", ev);
          break;
        case "herir":
          for (const k of targets(e.a)) r = healFraction(ctx, r, k, -e.fraccion, "herida", ev);
          break;
        case "experiencia":
          for (const k of targets(e.a)) r = addExperiencia(ctx, r, k, e.cantidad, causaExp, ev);
          break;
        case "cicatriz":
          if (e.accion === "quitar") {
            for (const k of targets(e.a, (u) => u.cicatrices.length > 0))
              r = removeScar(ctx, r, k, ev);
          } else {
            const max = config.caidas.maxCicatrices;
            for (const k of targets(e.a, (u) => u.cicatrices.length < max)) {
              r = clampAll(ctx, addScar(ctx, r, k, `${o.lugar}:${o.opcionId}`, ev), ev);
            }
          }
          break;
        case "afliccion":
          if (e.accion === "quitar") {
            for (const k of targets(e.a, (u) => u.aflicciones.length > 0)) {
              r = removeAffliction(ctx, r, k, undefined, "encuentro", ev);
            }
          } else {
            // DEC-137: Agotamiento es una aflicción corriente y entra en el sorteo.
            const pool = config.aflicciones.lista.map((a) => a.id);
            const id = e.id === "azar" ? (pool.length > 0 ? pick(pool, rand) : null) : e.id;
            if (id !== null) for (const k of targets(e.a)) r = giveAffliction(ctx, r, k, id, ev);
          }
          break;
        case "reliquia":
        case "pacto": {
          const clase = e.kind === "reliquia" ? "reliquia" : "pacto";
          const libres = availableRelics(ctx, r, clase);
          // DEC-141: el «azar» sortea solo entre Tier C y B y sin encargo; un id concreto sí admite cualquiera.
          const sorteo = relicPool(ctx, r, { clase, tiers: TIERS_SORTEO });
          const id = e.id === "azar" ? (sorteo.length > 0 ? pick(sorteo, rand) : null) : e.id;
          if (id !== null && libres.includes(id)) r = gainRelic(ctx, r, id, ev);
          break;
        }
        case "maldicion":
          if (e.accion === "quitar") {
            const vieja = curses(ctx, r)[0];
            if (vieja !== undefined) r = loseRelic(ctx, r, vieja, "encuentro", ev);
          } else {
            // DEC-148: la maldición al azar nunca es de encargo; un id concreto sí se pone.
            const libres = relicPool(ctx, r, { clase: "maldicion", tiers: TIERS_TODOS });
            const id = e.id === "azar" ? (libres.length > 0 ? pick(libres, rand) : null) : e.id;
            if (id !== null) r = gainRelic(ctx, r, id, ev);
          }
          break;
        case "reclutar":
          r = recruit(ctx, r, e.unidad, e.cicatrices ?? 0, rand, `${o.lugar}:${o.opcionId}`, ev);
          break;
        case "modificadorSiguiente":
          r = { ...r, modificadorSiguiente: e.id };
          ev.push({ tipo: "modificadorFijado", id: e.id });
          break;
        case "marchaSiguiente":
          r = { ...r, marchaSiguiente: e.factor };
          break;
        case "descansoSinCura":
          sinCura = true;
          break;
        case "azar": {
          // A-03: el resultado del sorteo queda en un evento para que la interfaz diga qué salió.
          const salio = rand() < e.prob;
          ev.push({
            tipo: "azarResuelto",
            opcionId: o.opcionId,
            ruta: String(idx),
            prob: e.prob,
            salio,
          });
          apply(salio ? e.si : e.no, String(idx));
          break;
        }
        case "ensenanza": {
          // Dentro de un `azar` el tipo y el id se sortean al aplicar; sin hueco de acción no hace nada.
          const t = resolveTeaching(ctx, r, e, rand);
          const [k] = targets("elegida");
          // El trofeo de élite y jefe se aprende con origen «trofeo» (ESP-012 §4.4, regla 13).
          const origen = o.causa === "botin" && o.opcionId === "trofeo" ? "trofeo" : causaExp;
          if (t && k !== undefined) r = teach(ctx, r, k, t.tipo, t.id, origen, ev);
          break;
        }
      }
    });
  };
  apply(efectos, "");
  return { run: r, sinCura };
}
