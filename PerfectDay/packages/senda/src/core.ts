/**
 * Piezas comunes de la máquina de estados de La Senda (ESP-009 §3.4, §4.6): avance del reloj, PV, entrada en
 * paradas, botín, efectos y ascensos. Funciones puras: reciben el estado y devuelven el siguiente. DEC-054.
 */
import { ATTRS, type Attr, type Efecto, type Luz } from "@perfectday/content";
import { autoDeploy, deployableCells } from "@perfectday/protocol";
import { pickWeightedAttr } from "@perfectday/rules-core";
import { afflictionEffects, companyAttrs, rivalAttrs, unitMaxPv } from "./attrs";
import { deadline, effectiveConfig, inVigil, lightAt } from "./clock";
import { generateRival } from "./rival";
import { pickWeightedIndex, rngFor, subSeed } from "./rng";
import type {
  AjusteAtributo,
  OpcionPendiente,
  Parada,
  Pendiente,
  RunEvent,
  RunState,
  RunUnit,
  SendaCtx,
} from "./types";

/** Orden por key numérica: u1, u2 … u10. */
export const keyNum = (key: string): number => Number(key.slice(1));
export const byKey = (a: RunUnit, b: RunUnit): number => keyNum(a.key) - keyNum(b.key);

export const unitOf = (run: RunState, key: string): RunUnit | undefined =>
  run.compania.find((u) => u.key === key);

export const updateUnit = (run: RunState, key: string, f: (u: RunUnit) => RunUnit): RunState => ({
  ...run,
  compania: run.compania.map((u) => (u.key === key ? f(u) : u)),
});

/** Avanza el reloj de la senda (nunca hacia atrás) con sus eventos: relojAvanzado, plazoVencido y vigilia. */
export function advanceClock(
  ctx: SendaCtx,
  run: RunState,
  minutos: number,
  causa: Extract<RunEvent, { tipo: "relojAvanzado" }>["causa"],
  ev: RunEvent[],
  opts: { readonly sinVigilia?: boolean } = {},
): RunState {
  const m = Math.max(0, Math.round(minutos));
  if (m === 0) return run;
  const antes = run.reloj;
  const next: RunState = { ...run, reloj: antes + m };
  ev.push({ tipo: "relojAvanzado", minutos: m, reloj: next.reloj, causa });
  const plazo = deadline(ctx, run);
  if (antes <= plazo && next.reloj > plazo) ev.push({ tipo: "plazoVencido", reloj: next.reloj });
  if (!opts.sinVigilia && !inVigil(ctx, run, antes) && inVigil(ctx, next)) {
    ev.push({ tipo: "vigiliaIniciada", reloj: next.reloj });
  }
  return next;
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

/** ¿La unidad tiene bloqueados los galones (aflicción sinGalones, también la de la vigilia)? */
export function sinGalones(ctx: SendaCtx, run: RunState, u: RunUnit): boolean {
  return afflictionEffects(ctx, run, u, run.reloj).some((a) => a.efecto.kind === "sinGalones");
}

export function addGalones(
  ctx: SendaCtx,
  run: RunState,
  key: string,
  cantidad: number,
  causa: Extract<RunEvent, { tipo: "galonesGanados" }>["causa"],
  ev: RunEvent[],
): RunState {
  const u = unitOf(run, key);
  if (!u || cantidad <= 0 || sinGalones(ctx, run, u)) return run;
  ev.push({ tipo: "galonesGanados", unidad: key, cantidad, causa });
  return updateUnit(run, key, (x) => ({ ...x, galones: x.galones + cantidad }));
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
    return parada ? [{ parada, base: c.minutos }] : [];
  });
}

/** PV con los que una unidad de la compañía empezaría una batalla (Fiebre y modificador pvInicial). */
export function initialPv(
  ctx: SendaCtx,
  run: RunState,
  u: RunUnit,
  reloj: number,
  modificador: string | null,
): number {
  const config = effectiveConfig(ctx, run.ascension);
  let pv = u.pv;
  for (const { efecto } of afflictionEffects(ctx, run, u, reloj)) {
    if (efecto.kind === "pvInicial") pv = Math.max(1, Math.round(pv * efecto.factor));
  }
  const mod = modificador ? config.modificadores.find((m) => m.id === modificador) : undefined;
  for (const e of mod?.efectos ?? []) {
    if (e.kind === "pvInicial" && e.bando !== "rival") pv = Math.max(1, Math.round(pv * e.factor));
  }
  return pv;
}

/** Entra en una parada (ESP-009 §3.4): visitadas, descanso del tramo y, si es de combate, su `pendiente`. */
export function enterStop(ctx: SendaCtx, run: RunState, parada: Parada, ev: RunEvent[]): RunState {
  const config = effectiveConfig(ctx, run.ascension);
  ev.push({ tipo: "paradaVisitada", paradaId: parada.id, tipoParada: parada.tipo });
  let r: RunState = { ...run, visitadas: [...run.visitadas, parada.id], descansoUsado: false };
  if (parada.tipo !== "batalla" && parada.tipo !== "elite" && parada.tipo !== "jefe") {
    // Encrucijada, campamento y mercado llegan en R2.
    return { ...r, fase: "mapa", pendiente: null };
  }
  const reloj = r.reloj;
  const luz: Luz = lightAt(config, reloj);
  const rival = generateRival(ctx, r, parada, reloj);
  // Modificador: el fijado por un encuentro (R2). El sorteo por probModificador llega con los modificadores (R2).
  const modificador = r.modificadorSiguiente;
  r = { ...r, modificadorSiguiente: null };
  const maps = [...ctx.maps].sort((a, b) => a.id.localeCompare(b.id));
  const needA = Math.min(config.compania.despliegueMax, r.compania.length);
  const i0 = subSeed(r.seed, "mapa-batalla", parada.id) % Math.max(1, maps.length);
  let map = maps[i0];
  for (let k = 0; k < maps.length; k++) {
    const m = maps[(i0 + k) % maps.length];
    if (!m) continue;
    if (
      deployableCells(ctx.catalog, m, "A").length >= needA &&
      deployableCells(ctx.catalog, m, "B").length >= rival.units.length
    ) {
      map = m;
      break;
    }
  }
  if (!map) throw new Error("La Senda necesita al menos un mapa");
  const ajustes: Record<string, readonly AjusteAtributo[]> = {};
  const malheridas: string[] = [];
  for (const u of r.compania) {
    ajustes[u.key] = companyAttrs(ctx, r, u, { luz, reloj, modificador }).batalla;
    if (
      initialPv(ctx, r, u, reloj, modificador) <
      config.caidas.umbralMalherida * unitMaxPv(ctx, r, u.key)
    ) {
      malheridas.push(u.key);
    }
  }
  const ajustesRival = rival.units.map(
    (x) =>
      rivalAttrs(ctx, r, x.unitId, ctx.catalog.units[x.unitId]?.baseAttrs ?? UNOS, luz, modificador)
        .batalla,
  );
  const pendiente: Pendiente = {
    fase: "despliegue",
    paradaId: parada.id,
    tipo: parada.tipo,
    mapId: map.id,
    rival,
    modificador,
    reloj,
    luz,
    ajustes,
    ajustesRival,
    maximo: config.compania.despliegueMax,
    malheridas,
  };
  return { ...r, fase: "despliegue", pendiente };
}

const UNOS = Object.fromEntries(ATTRS.map((a) => [a, 1])) as Record<Attr, number>;

/** Casillas de despliegue automático del bando A para n unidades en el mapa de la batalla. */
export function autoCells(ctx: SendaCtx, mapId: string, n: number) {
  const map = ctx.maps.find((m) => m.id === mapId);
  if (!map) throw new Error(`mapa desconocido: ${mapId}`);
  return autoDeploy(ctx.catalog, map, "A", n);
}

// ── Opciones y efectos ──────────────────────────────────────────────────────────────────────────

/** Kinds de Efecto que aplica el núcleo en esta ronda; el resto deja la opción no disponible (NO_DISPONIBLE). */
const EFECTOS_R1 = new Set<Efecto["kind"]>(["provisiones", "reloj", "curar", "herir", "galones"]);

export function buildOption(
  ctx: SendaCtx,
  run: RunState,
  id: string,
  texto: string,
  efectos: readonly Efecto[],
  provisiones = 0,
): OpcionPendiente {
  const minutos = efectos.reduce((s, e) => s + (e.kind === "reloj" ? e.minutos : 0), 0);
  const pideUnidad = efectos.some((e) => "a" in e && e.a === "elegida");
  let motivo: string | null = null;
  if (efectos.some((e) => !EFECTOS_R1.has(e.kind))) motivo = "NO_DISPONIBLE";
  else if (run.provisiones < provisiones) motivo = "PROVISIONES_INSUFICIENTES";
  return {
    id,
    texto,
    coste: { provisiones, minutos },
    efectos,
    pideUnidad,
    disponible: motivo === null,
    motivo,
  };
}

/** Unidades válidas como `unidad` de una opción (las que no la rechazarían con OBJETIVO_INVALIDO). */
export function validTargets(ctx: SendaCtx, run: RunState, o: OpcionPendiente): RunUnit[] {
  return [...run.compania].sort(byKey).filter((u) => {
    for (const e of o.efectos) {
      if (e.kind === "galones" && e.a === "elegida" && sinGalones(ctx, run, u)) return false;
    }
    return true;
  });
}

/** Aplica los efectos de una opción (los de R1). `lugar` identifica la subsemilla de los sorteos. */
export function applyEffects(
  ctx: SendaCtx,
  run: RunState,
  efectos: readonly Efecto[],
  unidad: string | undefined,
  lugar: string,
  opcionId: string,
  causa: "botin" | "encuentro",
  ev: RunEvent[],
): RunState {
  let r = run;
  efectos.forEach((e, i) => {
    const targets = (a: "todas" | "elegida" | "azar"): string[] => {
      const keys = [...r.compania].sort(byKey).map((u) => u.key);
      if (a === "todas") return keys;
      if (a === "elegida") return unidad ? [unidad] : [];
      const rand = rngFor(r.seed, "efecto", lugar, opcionId, i);
      const k = keys[Math.floor(rand() * keys.length) % keys.length];
      return k ? [k] : [];
    };
    switch (e.kind) {
      case "provisiones":
        r = addProvisiones(r, e.cantidad, causa, ev);
        break;
      case "reloj":
        r = advanceClock(ctx, r, e.minutos, "encuentro", ev);
        break;
      case "curar":
        for (const k of targets(e.a)) r = healFraction(ctx, r, k, e.fraccion, "cura", ev);
        break;
      case "herir":
        for (const k of targets(e.a)) r = healFraction(ctx, r, k, -e.fraccion, "herida", ev);
        break;
      case "galones":
        for (const k of targets(e.a)) r = addGalones(ctx, r, k, e.cantidad, causa, ev);
        break;
      default:
        break; // R2/R3: buildOption ya deja la opción no disponible
    }
  });
  return r;
}

/** Oferta de botín tras una victoria (ESP-009 §4.6, paso 11). */
export function lootOffer(
  ctx: SendaCtx,
  run: RunState,
  paradaId: string,
  origen: "batalla" | "elite" | "jefe",
): OpcionPendiente[] {
  const config = effectiveConfig(ctx, run.ascension);
  const rand = rngFor(run.seed, "botin", paradaId);
  const out: OpcionPendiente[] = [];
  const tabla = [...config.botin.tabla];
  const fromTabla = (n: number) => {
    for (let k = 0; k < n; k++) {
      const idx = pickWeightedIndex(
        tabla.map((t) => t.peso),
        rand,
      );
      const t = idx >= 0 ? tabla[idx] : undefined;
      if (!t) return;
      tabla.splice(idx, 1);
      out.push(buildOption(ctx, run, t.id, t.name, t.efectos));
    }
  };
  if (origen === "batalla") {
    fromTabla(config.botin.opciones);
    return out;
  }
  // Élite y jefe: reliquias y pactos (R2); los que falten se sustituyen por entradas de la tabla.
  const rec = origen === "elite" ? config.recompensaElite : config.recompensaJefe;
  fromTabla(rec.reliquias + rec.pactos);
  return out;
}

// ── Ascensos ────────────────────────────────────────────────────────────────────────────────────

/** Siguiente ascenso pendiente por orden de key y de rango, o null. */
export function nextAscension(
  ctx: SendaCtx,
  run: RunState,
): { readonly key: string; readonly rangoNuevo: number } | null {
  const config = effectiveConfig(ctx, run.ascension);
  const heroes = run.compania.filter((u) => u.rank >= config.compania.rangoHeroe).length;
  for (const u of [...run.compania].sort(byKey)) {
    const next = u.rank + 1;
    const umbral = config.galones.umbrales[String(next)];
    if (umbral === undefined || u.galones < umbral) continue;
    if (!ctx.catalog.ranks.some((x) => x.rank === next)) continue;
    if (next >= config.compania.rangoHeroe && u.rank < config.compania.rangoHeroe) {
      if (heroes >= config.compania.maxHeroes) continue;
    }
    return { key: u.key, rangoNuevo: next };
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
