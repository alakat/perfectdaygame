/**
 * Atributos de las unidades en la senda y en cada batalla: reliquias, aflicciones, vigilia, afinidad de luz y
 * modificador, con suelo 1 al final (ESP-009 §3.3 reglas 6 y 7, §4.3). DEC-059, DEC-061. Desglose por origen para la
 * interfaz (`attrBreakdown`, DEC-079).
 */
import {
  ATTRS,
  maxPvFor,
  type AfinidadDef,
  type Attr,
  type Attrs,
  type EfectoAfliccion,
  type EfectoModificador,
  type FiltroUnidad,
  type Luz,
} from "@perfectday/content";
import { rivalCatalog } from "./catalog";
import { effectiveConfig, inVigil, relicEffects } from "./clock";
import type { AjusteAtributo, RunState, RunUnit, SendaCtx } from "./types";

const NEUTRA: AfinidadDef = { afinidad: "neutra", attr: null };

/**
 * Afinidad de luz de una unidad del catálogo de rivales (base más arquetipos, N2-03): la de la unidad, la de su
 * clase o neutra.
 */
export function unitAffinity(ctx: SendaCtx, unitId: string): AfinidadDef {
  const luz = ctx.config.luz;
  const own = luz.porUnidad[unitId];
  if (own) return own;
  const classId = rivalCatalog(ctx).units[unitId]?.classId;
  return (classId !== undefined ? luz.porClase[classId] : undefined) ?? NEUTRA;
}

/** Ajustes de afinidad de una unidad con una luz; `anulaNegativos` aplica «sinPenaDeLuz». */
export function affinityAdjust(
  ctx: SendaCtx,
  unitId: string,
  luz: Luz,
  anulaNegativos = false,
): AjusteAtributo[] {
  const def = unitAffinity(ctx, unitId);
  const out: AjusteAtributo[] = [];
  for (const r of ctx.config.luz.reglas[def.afinidad]) {
    if (r.luz !== luz) continue;
    const attr = r.attr === "propio" ? def.attr : r.attr;
    if (attr === null) continue;
    if (anulaNegativos && r.delta < 0) continue;
    out.push({ attr, delta: r.delta, causa: "afinidad", origen: null });
  }
  return out;
}

function matchesFilter(ctx: SendaCtx, u: RunUnit, f: FiltroUnidad): boolean {
  const def = ctx.catalog.units[u.unitId];
  switch (f.kind) {
    case "todas":
      return true;
    case "clases":
      return def !== undefined && f.classIds.includes(def.classId);
    case "rangoMin":
      return u.rank >= f.rank;
    case "rangoMax":
      return u.rank <= f.rank;
    case "atributoMax":
      return u.attrs[f.attr] <= f.valor;
    case "conHechizo":
      return (def?.actions ?? []).some((a) => ctx.catalog.spells[a] !== undefined);
  }
}

/** Efectos de aflicción de una unidad: los suyos más el de la vigilia si la hay (sin duplicar). */
export function afflictionEffects(
  ctx: SendaCtx,
  run: RunState,
  u: RunUnit,
  reloj: number,
): { readonly id: string; readonly efecto: EfectoAfliccion; readonly vigilia: boolean }[] {
  const config = effectiveConfig(ctx, run.ascension);
  const out: { id: string; efecto: EfectoAfliccion; vigilia: boolean }[] = [];
  for (const a of u.aflicciones) {
    const def = config.aflicciones.lista.find((x) => x.id === a.id);
    if (def) out.push({ id: def.id, efecto: def.efecto, vigilia: false });
  }
  const vid = config.reloj.vigilia.afliccion;
  if (inVigil(ctx, run, reloj) && !u.aflicciones.some((a) => a.id === vid)) {
    const def = config.aflicciones.lista.find((x) => x.id === vid);
    if (def) out.push({ id: def.id, efecto: def.efecto, vigilia: true });
  }
  return out;
}

const floor1 = (base: Attrs, ajustes: readonly { attr: Attr; delta: number }[]): Attrs => {
  const r: Record<Attr, number> = { ...base };
  for (const a of ajustes) r[a.attr] += a.delta;
  for (const k of ATTRS) r[k] = Math.max(1, r[k]);
  return r;
};

/**
 * Sumandos de los atributos de una unidad de la compañía, con su causa y su origen: `fijos` no dependen de la batalla
 * (reliquias y aflicciones sin luz); `batalla`, sí (afinidad, reliquias y aflicciones con luz, vigilia y modificador).
 */
export function companyAdjustments(
  ctx: SendaCtx,
  run: RunState,
  u: RunUnit,
  opts: { readonly luz?: Luz; readonly reloj: number; readonly modificador?: string | null },
): { readonly fijos: readonly AjusteAtributo[]; readonly batalla: readonly AjusteAtributo[] } {
  const config = effectiveConfig(ctx, run.ascension);
  const fijos: AjusteAtributo[] = [];
  const batalla: AjusteAtributo[] = [];
  for (const rid of run.reliquias) {
    const def = config.reliquias.lista.find((r) => r.id === rid);
    for (const e of def?.efectos ?? []) {
      if (e.kind !== "atributo" || (e.bando ?? "compania") !== "compania") continue;
      if (!matchesFilter(ctx, u, e.filtro)) continue;
      const aj: AjusteAtributo = { attr: e.attr, delta: e.delta, causa: "reliquia", origen: rid };
      if (e.luz === undefined) fijos.push(aj);
      else if (e.luz === opts.luz) batalla.push(aj);
    }
  }
  for (const { id, efecto, vigilia } of afflictionEffects(ctx, run, u, opts.reloj)) {
    if (efecto.kind !== "atributo") continue;
    if (vigilia) {
      if (efecto.luz === undefined || efecto.luz === opts.luz) {
        batalla.push({ attr: efecto.attr, delta: efecto.delta, causa: "vigilia", origen: null });
      }
    } else if (efecto.luz === undefined) {
      fijos.push({ attr: efecto.attr, delta: efecto.delta, causa: "afliccion", origen: id });
    } else if (efecto.luz === opts.luz) {
      batalla.push({ attr: efecto.attr, delta: efecto.delta, causa: "afliccion", origen: id });
    }
  }
  if (opts.luz !== undefined) {
    const def = unitAffinity(ctx, u.unitId);
    const anula = relicEffects(ctx, run).some(
      (e) => e.kind === "sinPenaDeLuz" && e.afinidad === def.afinidad,
    );
    batalla.push(...affinityAdjust(ctx, u.unitId, opts.luz, anula));
  }
  const mod = opts.modificador
    ? config.modificadores.find((m) => m.id === opts.modificador)
    : undefined;
  for (const e of mod?.efectos ?? []) {
    if (e.kind === "atributo" && e.bando !== "rival") {
      batalla.push({ attr: e.attr, delta: e.delta, causa: "modificador", origen: mod?.id ?? null });
    }
  }
  return { fijos, batalla };
}

/**
 * Atributos de una unidad de la compañía. Devuelve también los sumandos que dependen de la batalla (afinidad,
 * reliquias y aflicciones con luz, vigilia y modificador), como valores nominales para `pendiente.ajustes`.
 */
export function companyAttrs(
  ctx: SendaCtx,
  run: RunState,
  u: RunUnit,
  opts: { readonly luz?: Luz; readonly reloj: number; readonly modificador?: string | null },
): { readonly attrs: Attrs; readonly batalla: readonly AjusteAtributo[] } {
  const { fijos, batalla } = companyAdjustments(ctx, run, u, opts);
  return { attrs: floor1(u.attrs, [...fijos, ...batalla]), batalla };
}

/** Atributos de una unidad rival en una batalla: sorteados + afinidad + reliquias de bando rival + modificador. */
export function rivalAttrs(
  ctx: SendaCtx,
  run: RunState,
  unitId: string,
  base: Attrs,
  luz: Luz,
  modificador: string | null,
  /** `ajustes` del asalto («atrincherados», ESP-012 §4.1): los de atributo del bando rival o de los dos. */
  ajustesAsalto: readonly EfectoModificador[] = [],
): { readonly attrs: Attrs; readonly batalla: readonly AjusteAtributo[] } {
  const config = effectiveConfig(ctx, run.ascension);
  const batalla: AjusteAtributo[] = [...affinityAdjust(ctx, unitId, luz)];
  for (const e of ajustesAsalto) {
    if (e.kind === "atributo" && e.bando !== "compania") {
      batalla.push({ attr: e.attr, delta: e.delta, causa: "modificador", origen: null });
    }
  }
  for (const e of relicEffects(ctx, run)) {
    if (e.kind === "atributo" && e.bando === "rival" && (e.luz === undefined || e.luz === luz)) {
      batalla.push({ attr: e.attr, delta: e.delta, causa: "reliquia", origen: null });
    }
  }
  const mod = modificador ? config.modificadores.find((m) => m.id === modificador) : undefined;
  for (const e of mod?.efectos ?? []) {
    if (e.kind === "atributo" && e.bando !== "compania") {
      batalla.push({ attr: e.attr, delta: e.delta, causa: "modificador", origen: mod?.id ?? null });
    }
  }
  return { attrs: floor1(base, batalla), batalla };
}

const unitByKey = (run: RunState, key: string): RunUnit => {
  const u = run.compania.find((x) => x.key === key);
  if (!u) throw new Error(`unidad desconocida: ${key}`);
  return u;
};

/**
 * Atributos de una unidad de la compañía con suelo 1. Sin `luz`: persistentes + reliquias y aflicciones que no
 * dependen de la luz + vigilia. Con `luz`: además la afinidad de luz y lo condicionado a esa luz.
 */
export function unitAttrs(ctx: SendaCtx, run: RunState, key: string, luz?: Luz): Attrs {
  const opts = luz === undefined ? { reloj: run.reloj } : { reloj: run.reloj, luz };
  return companyAttrs(ctx, run, unitByKey(run, key), opts).attrs;
}

/** PV máximos de una unidad de la compañía; no dependen de la luz (ESP-009 §3.1, validación 4). */
export function unitMaxPv(ctx: SendaCtx, run: RunState, key: string): number {
  return maxPvFor(ctx.catalog.rules, unitAttrs(ctx, run, key).VIT); // DEC-096
}

/** Desglose de un atributo: base, ajustes con su causa y origen, y valor efectivo (ESP-012 §4.3). */
export interface DesgloseAtributo {
  readonly base: number;
  readonly ajustes: readonly AjusteAtributo[];
  readonly efectivo: number;
}

/**
 * Desglose por origen de cada atributo de una unidad de la compañía (DEC-079). Sin `luz`, sin ajustes de luz.
 * `base` = atributos persistentes sin cicatrices; las cicatrices van como ajustes de causa "cicatriz". `efectivo`
 * coincide con unitAttrs().
 */
export function attrBreakdown(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  luz?: Luz,
): Readonly<Record<Attr, DesgloseAtributo>> {
  const config = effectiveConfig(ctx, run.ascension);
  const u = unitByKey(run, key);
  const cicatrices: AjusteAtributo[] = [];
  for (const c of u.cicatrices) {
    const def = config.caidas.cicatrices.find((x) => x.id === c.id);
    if (c.attr !== null && def) {
      cicatrices.push({ attr: c.attr, delta: def.delta, causa: "cicatriz", origen: c.id });
    }
  }
  const opts = luz === undefined ? { reloj: run.reloj } : { reloj: run.reloj, luz };
  const { fijos, batalla } = companyAdjustments(ctx, run, u, opts);
  const todos = [...cicatrices, ...fijos, ...batalla];
  const efectivos = floor1(u.attrs, [...fijos, ...batalla]);
  const out = {} as Record<Attr, DesgloseAtributo>;
  for (const a of ATTRS) {
    const marcas = cicatrices.filter((x) => x.attr === a).reduce((s, x) => s + x.delta, 0);
    out[a] = {
      base: u.attrs[a] - marcas,
      ajustes: todos.filter((x) => x.attr === a),
      efectivo: efectivos[a],
    };
  }
  return out;
}

/** Ajustes de batalla previstos para cada unidad de la compañía con una luz y un reloj (Llegada.ajustes). */
export function battleAdjustments(
  ctx: SendaCtx,
  run: RunState,
  luz: Luz,
  reloj: number,
): Record<string, readonly AjusteAtributo[]> {
  const out: Record<string, readonly AjusteAtributo[]> = {};
  for (const u of run.compania) out[u.key] = companyAttrs(ctx, run, u, { luz, reloj }).batalla;
  return out;
}
