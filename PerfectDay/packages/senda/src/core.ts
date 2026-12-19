/**
 * Piezas comunes de la máquina de estados de La Senda (ESP-009 §3.4, §4.6): avance del reloj, PV, entrada en
 * paradas, botín, efectos y ascensos. Funciones puras: reciben el estado y devuelven el siguiente. DEC-054, DEC-065,
 * DEC-066.
 */
import { ATTRS, type Attr, type PlantillaDef } from "@perfectday/content";
import { pickWeightedAttr } from "@perfectday/rules-core";
import { afflictionEffects, unitMaxPv } from "./attrs";
import { dayLength, effectiveConfig, relicEffects } from "./clock";
import { rngFor } from "./rng";
import type { Parada, RunEvent, RunState, RunUnit, SendaCtx } from "./types";

/** Orden por key numérica: u1, u2 … u10. */
export const keyNum = (key: string): number => Number(key.slice(1));
export const byKey = (a: RunUnit, b: RunUnit): number => keyNum(a.key) - keyNum(b.key);

export const unitOf = (run: RunState, key: string): RunUnit | undefined =>
  run.compania.find((u) => u.key === key);

export const updateUnit = (run: RunState, key: string, f: (u: RunUnit) => RunUnit): RunState => ({
  ...run,
  compania: run.compania.map((u) => (u.key === key ? f(u) : u)),
});

/** Avanza el reloj de la senda `tramos` tramos enteros (nunca hacia atrás): relojAvanzado y cierre de días (DEC-137). */
export function advanceClock(
  ctx: SendaCtx,
  run: RunState,
  tramos: number,
  causa: Extract<RunEvent, { tipo: "relojAvanzado" }>["causa"],
  ev: RunEvent[],
  opts: { readonly sinCierre?: boolean } = {},
): RunState {
  const m = Math.max(0, Math.trunc(tramos));
  if (m === 0) return run;
  const next: RunState = { ...run, reloj: run.reloj + m };
  ev.push({ tipo: "relojAvanzado", tramos: m, reloj: next.reloj, causa });
  return opts.sinCierre ? next : closeDays(ctx, next, ev);
}

/** ¿Es perfecto un día con estas batallas y bajas? (ESP-009 §3.4; regla única, la usa también la previsión). */
export function isPerfectDay(
  dp: { readonly batallas: number; readonly maxBajas: number },
  d: { readonly batallas: number; readonly bajas: number },
): boolean {
  return d.batallas >= dp.batallas && d.bajas <= dp.maxBajas;
}

/** Cierra el día en curso (ESP-009 §3.4): evento diaCerrado y, si fue perfecto, sus provisiones (si `dar`). */
export function closeDay(ctx: SendaCtx, run: RunState, ev: RunEvent[], dar: boolean): RunState {
  const dp = effectiveConfig(ctx, run.ascension).reloj.diaPerfecto;
  const d = run.diaEnCurso;
  const perfecto = isPerfectDay(dp, d);
  ev.push({ tipo: "diaCerrado", dia: d.dia, batallas: d.batallas, bajas: d.bajas, perfecto });
  let r: RunState = {
    ...run,
    diasCerrados: run.diasCerrados + 1,
    diasPerfectos: run.diasPerfectos + (perfecto ? 1 : 0),
    diaEnCurso: { dia: d.dia + 1, batallas: 0, bajas: 0 },
  };
  if (perfecto && dar) r = addProvisiones(r, dp.provisiones, "diaPerfecto", ev);
  return r;
}

/** Cierra cada día (de alba a alba: cada D tramos) que el reloj haya dejado atrás. */
export function closeDays(ctx: SendaCtx, run: RunState, ev: RunEvent[]): RunState {
  const dia = Math.floor(run.reloj / dayLength(effectiveConfig(ctx, run.ascension))) + 1;
  let r = run;
  for (let guard = 0; r.diaEnCurso.dia < dia && guard < 1000; guard++)
    r = closeDay(ctx, r, ev, true);
  return r;
}

/** DEC-141, DEC-149: alguna reliquia de la senda lleva `sinCicatrices` (bloquea las cicatrices negativas). */
export function blocksScars(ctx: SendaCtx, run: RunState): boolean {
  return relicEffects(ctx, run).some((e) => e.kind === "sinCicatrices");
}

/** Cicatriz de una caída malherida o de un efecto (ESP-009 §4.6, paso 5; ESP-008 §6.3). */
export function addScar(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  etiqueta: string,
  ev: RunEvent[],
): RunState {
  const list = effectiveConfig(ctx, run.ascension).caidas.cicatrices;
  const u = unitOf(run, key);
  if (!u || list.length === 0) return run;
  const start =
    Math.floor(rngFor(run.seed, "cicatriz", key, etiqueta)() * list.length) % list.length;
  let chosen: { id: string; attr: Attr | null; delta: number } | null = null;
  for (let k = 0; k < list.length; k++) {
    const c = list[(start + k) % list.length];
    if (c && u.attrs[c.attr] > 1) {
      chosen = c;
      break;
    }
  }
  const sorteada = list[start];
  // DEC-141, DEC-149: con `sinCicatrices` no se aplica la cicatriz negativa (la sorteada); las de delta >= 0 sí.
  if (((chosen ?? sorteada)?.delta ?? 0) < 0 && blocksScars(ctx, run)) return run;
  const scar = chosen ?? { id: sorteada?.id ?? "", attr: null, delta: 0 };
  ev.push({ tipo: "cicatrizRecibida", unidad: key, cicatrizId: scar.id, attr: scar.attr });
  return updateUnit(run, key, (x) => ({
    ...x,
    attrs:
      scar.attr === null
        ? x.attrs
        : { ...x.attrs, [scar.attr]: Math.max(1, x.attrs[scar.attr] + scar.delta) },
    cicatrices: [...x.cicatrices, { id: scar.id, attr: scar.attr }],
  }));
}

/** Fija los PV de una unidad (entre 1 y su máximo) con su evento. */
export function setPv(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  pv: number,
  causa: Extract<RunEvent, { tipo: "pvCambiados" }>["causa"],
  ev: RunEvent[],
): RunState {
  const u = unitOf(run, key);
  if (!u) return run;
  const nuevo = Math.max(1, Math.min(unitMaxPv(ctx, run, key), Math.round(pv)));
  if (nuevo === u.pv) return run;
  ev.push({ tipo: "pvCambiados", unidad: key, delta: nuevo - u.pv, pv: nuevo, causa });
  return updateUnit(run, key, (x) => ({ ...x, pv: nuevo }));
}

/** Recorta los PV de toda la compañía a su máximo (ESP-009 §3.3, regla 7). */
export function clampAll(ctx: SendaCtx, run: RunState, ev: RunEvent[]): RunState {
  let r = run;
  for (const u of run.compania) {
    if (u.pv > unitMaxPv(ctx, r, u.key)) r = setPv(ctx, r, u.key, u.pv, "recorte", ev);
  }
  return r;
}

/** Cura (fracción > 0) o hiere (fracción < 0) a una unidad sobre sus PV máximos; nunca baja de 1 PV. */
export function healFraction(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  fraccion: number,
  causa: Extract<RunEvent, { tipo: "pvCambiados" }>["causa"],
  ev: RunEvent[],
): RunState {
  const u = unitOf(run, key);
  if (!u) return run;
  return setPv(ctx, run, key, u.pv + Math.round(fraccion * unitMaxPv(ctx, run, key)), causa, ev);
}

/** ¿La unidad tiene bloqueada la experiencia (aflicción sinExperiencia)? DEC-066. */
export function sinExperiencia(ctx: SendaCtx, run: RunState, u: RunUnit): boolean {
  return afflictionEffects(ctx, run, u).some((a) => a.efecto.kind === "sinExperiencia");
}

/** Suma experiencia acumulada (no se reinicia al ascender) con su evento. */
export function addExperiencia(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  cantidad: number,
  causa: Extract<RunEvent, { tipo: "experienciaGanada" }>["causa"],
  ev: RunEvent[],
): RunState {
  const u = unitOf(run, key);
  if (!u || cantidad <= 0 || sinExperiencia(ctx, run, u)) return run;
  ev.push({ tipo: "experienciaGanada", unidad: key, cantidad, causa });
  return updateUnit(run, key, (x) => ({ ...x, experiencia: x.experiencia + cantidad }));
}

export function addProvisiones(
  run: RunState,
  cantidad: number,
  causa: Extract<RunEvent, { tipo: "provisionesCambiadas" }>["causa"],
  ev: RunEvent[],
): RunState {
  const provisiones = Math.max(0, run.provisiones + cantidad);
  const delta = provisiones - run.provisiones;
  if (delta === 0) return run;
  ev.push({ tipo: "provisionesCambiadas", cantidad: delta, provisiones, causa });
  return { ...run, provisiones };
}

// ── Plazas de despliegue (DEC-069) ──────────────────────────────────────────────────────────────

/**
 * Plazas efectivas en una batalla: run.plazas más los efectos `plazas` de las reliquias (los de `solo: "jefe"`,
 * solo en jefes; "jefeFinal" cuenta como "jefe"), entre plazasMin y plazasMax (ESP-012 §4.4, regla 6).
 */
export function deploySlots(ctx: SendaCtx, run: RunState, tipo: PlantillaDef["tipo"]): number {
  const c = effectiveConfig(ctx, run.ascension).compania;
  const jefe = tipo === "jefe" || tipo === "jefeFinal";
  let n = run.plazas;
  for (const e of relicEffects(ctx, run)) {
    if (e.kind === "plazas" && (e.solo === undefined || jefe)) n += e.delta;
  }
  return Math.max(c.plazasMin, Math.min(c.plazasMax, n));
}

// ── Paradas ─────────────────────────────────────────────────────────────────────────────────────

/** Paradas elegibles con la duración base de su marcha, en orden (ESP-009 §3.4, `elegirParada`). */
export function eligibleStops(run: RunState): { readonly parada: Parada; readonly base: number }[] {
  const all = Object.values(run.paradas);
  const entradaDe = (acto: number) =>
    all
      .filter((p) => p.acto === acto && p.etapa === 1)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((parada) => ({ parada, base: parada.entrada ?? 0 }));
  const lastId = run.visitadas[run.visitadas.length - 1];
  if (lastId === undefined) return entradaDe(1);
  const last = run.paradas[lastId];
  if (!last) return [];
  if (last.tipo === "jefe") return entradaDe(last.acto + 1);
  return last.siguientes.flatMap((c) => {
    const parada = run.paradas[c.a];
    return parada ? [{ parada, base: c.tramos }] : [];
  });
}

/** PV con los que una unidad de la compañía empezaría una batalla (Fiebre y modificador pvInicial). */
export function initialPv(
  ctx: SendaCtx,
  run: RunState,
  u: RunUnit,
  modificador: string | null, // DEC-137: sin reloj (era de la vigilia)
): number {
  const config = effectiveConfig(ctx, run.ascension);
  let pv = u.pv;
  for (const { efecto } of afflictionEffects(ctx, run, u)) {
    if (efecto.kind === "pvInicial") pv = Math.max(1, Math.round(pv * efecto.factor));
  }
  const mod = modificador ? config.modificadores.find((m) => m.id === modificador) : undefined;
  for (const e of mod?.efectos ?? []) {
    if (e.kind === "pvInicial" && e.bando !== "rival") pv = Math.max(1, Math.round(pv * e.factor));
  }
  return pv;
}

/**
 * La unidad empieza malherida una batalla con ese modificador: sus PV de entrada (`initialPv`) quedan por
 * debajo de `caidas.umbralMalherida` de sus PV máximos. Si cae, se lleva una cicatriz (o muere con las llenas).
 */
export function isBadlyWounded(
  ctx: SendaCtx,
  run: RunState,
  u: RunUnit,
  modificador: string | null,
): boolean {
  const config = effectiveConfig(ctx, run.ascension);
  return (
    initialPv(ctx, run, u, modificador) < config.caidas.umbralMalherida * unitMaxPv(ctx, run, u.key)
  );
}

// ── Ascensos ────────────────────────────────────────────────────────────────────────────────────

/** P-04: rango al que asciende ya la unidad (experiencia en el umbral, rango en el catálogo y hueco de héroe) o null. */
export function ascensionRank(ctx: SendaCtx, run: RunState, u: RunUnit): number | null {
  const config = effectiveConfig(ctx, run.ascension);
  const next = u.rank + 1;
  const umbral = config.experiencia.umbrales[String(next)];
  if (umbral === undefined || u.experiencia < umbral) return null;
  if (!ctx.catalog.ranks.some((x) => x.rank === next)) return null;
  if (next >= config.compania.rangoHeroe && u.rank < config.compania.rangoHeroe) {
    const heroes = run.compania.filter((x) => x.rank >= config.compania.rangoHeroe).length;
    if (heroes >= config.compania.maxHeroes) return null;
  }
  return next;
}

/** Siguiente ascenso pendiente por orden de key y de rango, o null. */
export function nextAscension(
  ctx: SendaCtx,
  run: RunState,
): { readonly key: string; readonly rangoNuevo: number } | null {
  for (const u of [...run.compania].sort(byKey)) {
    const rangoNuevo = ascensionRank(ctx, run, u);
    if (rangoNuevo !== null) return { key: u.key, rangoNuevo };
  }
  return null;
}

const attrPoints = (ctx: SendaCtx, rank: number) =>
  ctx.catalog.ranks.find((r) => r.rank === rank)?.attrPoints ?? 0;

/** Los 2 atributos distintos que se ofrecen en un punto de ascenso. */
export function ascensionChoices(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  rangoNuevo: number,
  punto: number,
): Attr[] {
  const u = unitOf(run, key);
  const cls = u ? ctx.catalog.classes[ctx.catalog.units[u.unitId]?.classId ?? ""] : undefined;
  const w =
    cls?.growthWeights ?? (Object.fromEntries(ATTRS.map((a) => [a, 1])) as Record<Attr, number>);
  const rand = rngFor(run.seed, "ascenso", key, rangoNuevo, punto);
  const first = pickWeightedAttr(w, rand());
  const w2 = { ...w, [first]: 0 };
  const total = ATTRS.reduce((s, a) => s + w2[a], 0);
  const second = total > 0 ? pickWeightedAttr(w2, rand()) : ATTRS.find((a) => a !== first);
  return [first, second && second !== first ? second : (ATTRS.find((a) => a !== first) as Attr)];
}

/** Pasa al siguiente ascenso pendiente o vuelve al mapa. */
export function toAscensionOrMap(ctx: SendaCtx, run: RunState, ev: RunEvent[]): RunState {
  let r = run;
  for (let guard = 0; guard < 50; guard++) {
    const next = nextAscension(ctx, r);
    if (!next) return { ...r, fase: "mapa", pendiente: null };
    const u = unitOf(r, next.key);
    if (!u) break;
    const puntos = attrPoints(ctx, next.rangoNuevo) - attrPoints(ctx, u.rank);
    if (puntos > 0) {
      return {
        ...r,
        fase: "ascenso",
        pendiente: {
          fase: "ascenso",
          unidad: next.key,
          rangoNuevo: next.rangoNuevo,
          punto: 1,
          puntos,
          opciones: ascensionChoices(ctx, r, next.key, next.rangoNuevo, 1),
        },
      };
    }
    ev.push({ tipo: "ascenso", unidad: next.key, rango: next.rangoNuevo });
    r = updateUnit(r, next.key, (x) => ({ ...x, rank: next.rangoNuevo }));
  }
  return { ...r, fase: "mapa", pendiente: null };
}
