/**
 * Entrada en las paradas (ESP-009 §3.4 «Entrada en una parada», §4.6): combate (rival, mapa, luz, modificador y
 * ajustes), encrucijada, campamento y mercado; botín; descansos y malos encuentros. DEC-058, DEC-059, DEC-060,
 * DEC-061, DEC-065 (tramos), DEC-068 (rival por plantilla), DEC-069 (plazas), DEC-080 (recluta de campamento).
 */
import { ATTRS, type Attr, type Luz, type TipoDescanso } from "@perfectday/content";
import { autoDeploy, deployableCells, unitCost } from "@perfectday/protocol";
import type { Llegada } from "./types";
import { companyAttrs, rivalAttrs, unitMaxPv } from "./attrs";
import { rivalCatalog } from "./catalog";
import {
  deadlineReinforcements,
  effectiveConfig,
  inVigil,
  lightAt,
  nextSlotStart,
  relicEffects,
  relicFactor,
  slotAt,
} from "./clock";
import { byKey, deploySlots, initialPv } from "./core";
import { healAllowed } from "./curaciones"; // DEC-124
import {
  availableRelics,
  buildOption,
  relicClass,
  removeAffliction,
  resolveVisible,
  teachingName,
  withExit,
  type EnsenanzaDeRival,
} from "./effects";
import { availability, marketPending, slotOption } from "./market";
import { assaultDef, generateRival, rivalWarnings, templateType } from "./rival";
import { pick, pickWeightedIndex, rngFor, subSeed } from "./rng";
import type {
  AjusteAtributo,
  ArticuloMercado,
  EstadoAsalto,
  OpcionDescanso,
  OpcionPendiente,
  Parada,
  Pendiente,
  RivalPendiente,
  RunEvent,
  RunState,
  SendaCtx,
  UnidadRival,
} from "./types";

/** Precio con multiplicadores: siempre hacia arriba (ESP-009 §3.3 regla 9; §4.6, regla cerrada 8). */
export const ceilPrice = (x: number): number => Math.ceil(x - 1e-9);

/** `origen` de las etiquetas (ESP-009 §4.2): la última parada visitada o "a<acto>" si el acto no tiene ninguna. */
export function originOf(run: RunState): string {
  const lastId = run.visitadas[run.visitadas.length - 1];
  if (lastId === undefined) return "a1";
  const last = run.paradas[lastId];
  return last?.tipo === "jefe" ? `a${last.acto + 1}` : lastId;
}

const UNOS = Object.fromEntries(ATTRS.map((a) => [a, 1])) as Record<Attr, number>;

/** Casillas de despliegue automático del bando A para n unidades en el mapa de la batalla. */
export function autoCells(ctx: SendaCtx, mapId: string, n: number) {
  const map = ctx.maps.find((m) => m.id === mapId);
  if (!map) throw new Error(`mapa desconocido: ${mapId}`);
  return autoDeploy(ctx.catalog, map, "A", n);
}

/** Entra en una parada (ESP-009 §3.4): visitadas, descanso del tramo y su `pendiente`. */
export function enterStop(ctx: SendaCtx, run: RunState, parada: Parada, ev: RunEvent[]): RunState {
  ev.push({ tipo: "paradaVisitada", paradaId: parada.id, tipoParada: parada.tipo });
  const r: RunState = { ...run, visitadas: [...run.visitadas, parada.id], descansoUsado: false };
  switch (parada.tipo) {
    case "encrucijada":
      return encounterStop(ctx, r, parada);
    case "campamento": {
      const rc: RunState = { ...r, fase: "campamento" };
      return {
        ...rc,
        pendiente: {
          fase: "campamento",
          paradaId: parada.id,
          descansos: (["alto", "acamparAlba", "acamparOcaso"] as const).map((d) =>
            restOption(ctx, rc, d, "campamento"),
          ),
          entrenar: trainOption(ctx, rc),
          plaza: slotOption(ctx, rc),
          recluta: campRecruit(ctx, rc, parada),
        },
      };
    }
    case "mercado": {
      const rm: RunState = { ...r, fase: "mercado" };
      return { ...rm, pendiente: marketPending(ctx, rm, parada) };
    }
    default:
      return combatStop(ctx, r, parada);
  }
}

/** Modificador de la batalla: el fijado por un encuentro o, en batallas y élites, el sorteado (ESP-009 §4.6). */
function battleModifier(ctx: SendaCtx, run: RunState, parada: Parada): string | null {
  if (run.modificadorSiguiente !== null) return run.modificadorSiguiente;
  if (parada.tipo === "jefe") return null;
  const config = effectiveConfig(ctx, run.ascension);
  const rand = rngFor(run.seed, "modificador", parada.id);
  if (!(rand() < config.generador.probModificador)) return null;
  const pool = config.modificadores.filter((m) => m.peso > 0);
  const idx = pickWeightedIndex(
    pool.map((m) => m.peso),
    rand,
  );
  return pool[idx]?.id ?? null;
}

/**
 * Rival de una parada de combate al llegar con `reloj` (ESP-012 §4.4, regla 9): el de la plantilla más las unidades
 * del modificador «refuerzo» en el primer asalto, con sus avisos (regla 15). Es el mismo en `arrivals` y al entrar.
 */
export function stopRival(
  ctx: SendaCtx,
  run: RunState,
  parada: Parada,
  reloj: number,
): { readonly rival: RivalPendiente; readonly modificador: string | null } {
  const config = effectiveConfig(ctx, run.ascension);
  const modificador = battleModifier(ctx, run, parada);
  const base = generateRival(ctx, run, parada, reloj);
  // «Refuerzos» (ESP-010 §6.2): unidades de reloj.recargo.unidad (la morralla del catálogo de rivales) a su rango.
  const mod = config.modificadores.find((m) => m.id === modificador);
  const extra: UnidadRival[] = [];
  for (const e of mod?.efectos ?? []) {
    if (e.kind !== "refuerzo") continue;
    for (let k = 0; k < e.unidades; k++)
      extra.push({ unitId: config.reloj.recargo.unidad, rank: e.rank, sentencia: false });
  }
  const [primero, ...resto] = base.asaltos;
  const asaltos = primero ? [{ ...primero, units: [...primero.units, ...extra] }, ...resto] : [];
  const tipo = templateType(config, parada);
  const avisos = rivalWarnings(ctx, run, { ...base, asaltos }, tipo, extra.length > 0);
  return { rival: { ...base, asaltos, avisos }, modificador };
}

/** Lo que el mapa enseña de una parada alcanzable al llegar con `reloj` (ESP-012 §4.2, `Llegada`). */
export function arrivalAt(
  ctx: SendaCtx,
  run: RunState,
  parada: Parada,
  tramos: number,
  riesgo: number,
): Llegada {
  const config = effectiveConfig(ctx, run.ascension);
  const reloj = run.reloj + tramos;
  const luz = lightAt(config, reloj);
  const ajustes: Record<string, readonly AjusteAtributo[]> = {};
  for (const u of run.compania) ajustes[u.key] = companyAttrs(ctx, run, u, { luz, reloj }).batalla;
  const combate = parada.tipo === "batalla" || parada.tipo === "elite" || parada.tipo === "jefe";
  // A-06: el rival y el modificador que fijaría `combatStop` al entrar (deterministas por semilla y parada).
  const previsto = combate ? stopRival(ctx, run, parada, reloj) : null;
  return {
    paradaId: parada.id,
    tramos,
    reloj,
    franja: slotAt(config, reloj),
    luz,
    riesgo,
    refuerzosPlazo: deadlineReinforcements(ctx, run, reloj),
    ajustes,
    rival: previsto?.rival ?? null,
    modificador: previsto?.modificador ?? null,
  };
}

function combatStop(ctx: SendaCtx, run: RunState, parada: Parada): RunState {
  if (parada.tipo !== "batalla" && parada.tipo !== "elite" && parada.tipo !== "jefe") return run;
  const config = effectiveConfig(ctx, run.ascension);
  const reloj = run.reloj;
  const luz: Luz = lightAt(config, reloj);
  const { rival, modificador } = stopRival(ctx, run, parada, reloj);
  let r: RunState = { ...run, modificadorSiguiente: null };
  const plazas = deploySlots(ctx, r, templateType(config, parada));
  const maps = [...ctx.maps].sort((a, b) => a.id.localeCompare(b.id));
  const needA = Math.min(plazas, r.compania.length);
  const needB = Math.max(0, ...rival.asaltos.map((a) => a.units.length));
  const i0 = subSeed(r.seed, "mapa-batalla", parada.id) % Math.max(1, maps.length);
  let map = maps[i0];
  for (let k = 0; k < maps.length; k++) {
    const m = maps[(i0 + k) % maps.length];
    if (!m) continue;
    if (
      deployableCells(ctx.catalog, m, "A").length >= needA &&
      deployableCells(ctx.catalog, m, "B").length >= needB
    ) {
      map = m;
      break;
    }
  }
  if (!map) throw new Error("La Senda necesita al menos un mapa");
  const pendiente = deployPending(
    ctx,
    r,
    { paradaId: parada.id, tipo: parada.tipo, mapId: map.id, rival, modificador, reloj, luz },
    {
      asalto: 1,
      asaltos: rival.asaltos.length,
      bloqueadas: [],
      participantes: [],
      utPrevias: 0,
      pvRival: null,
    },
  );
  r = { ...r, fase: "despliegue", pendiente };
  return r;
}

type Despliegue = Extract<Pendiente, { fase: "despliegue" }>;

/**
 * `pendiente` de la fase "despliegue" de un asalto (ESP-012 §4.2): ajustes de la compañía y de las rivales del asalto
 * (con los `ajustes` del asalto), plazas efectivas, máximo (sin las bloqueadas) y malheridas. Lo usan la entrada en
 * la parada y el relevo entre asaltos (N2-06).
 */
export function deployPending(
  ctx: SendaCtx,
  run: RunState,
  b: Pick<Despliegue, "paradaId" | "tipo" | "mapId" | "rival" | "modificador" | "reloj" | "luz">,
  estado: EstadoAsalto,
): Despliegue {
  const config = effectiveConfig(ctx, run.ascension);
  const { reloj, luz, modificador, rival } = b;
  const parada = run.paradas[b.paradaId];
  const plazas = parada
    ? deploySlots(ctx, run, templateType(config, parada))
    : config.compania.plazasIniciales;
  const ajustes: Record<string, readonly AjusteAtributo[]> = {};
  const malheridas: string[] = [];
  for (const u of run.compania) {
    ajustes[u.key] = companyAttrs(ctx, run, u, { luz, reloj, modificador }).batalla;
    if (
      initialPv(ctx, run, u, reloj, modificador) <
      config.caidas.umbralMalherida * unitMaxPv(ctx, run, u.key)
    ) {
      malheridas.push(u.key);
    }
  }
  const rcat = rivalCatalog(ctx);
  const ajustesAsalto = assaultDef(config, rival.plantillaId, estado.asalto)?.ajustes ?? [];
  const ajustesRival = (rival.asaltos[estado.asalto - 1]?.units ?? []).map(
    (x) =>
      rivalAttrs(
        ctx,
        run,
        x.unitId,
        rcat.units[x.unitId]?.baseAttrs ?? UNOS,
        luz,
        modificador,
        ajustesAsalto,
      ).batalla,
  );
  const libres = run.compania.filter((u) => !estado.bloqueadas.includes(u.key)).length;
  return {
    fase: "despliegue",
    ...b,
    ajustes,
    ajustesRival,
    plazas,
    maximo: Math.min(plazas, libres),
    malheridas,
    ...estado,
  };
}

/**
 * Recluta del campamento con muerte permanente (regla cerrada 15 del carril N): una unidad de rango igual al acto,
 * sorteada con la subsemilla «recluta-campamento»; se compra con `comprar` y el id "recluta.campamento".
 */
function campRecruit(ctx: SendaCtx, run: RunState, parada: Parada): ArticuloMercado | null {
  const config = effectiveConfig(ctx, run.ascension);
  if (!run.muertePermanente || config.modos.muertePermanente.reclutaEnCampamento < 1) return null;
  const ids = Object.keys(ctx.catalog.units).sort();
  if (ids.length === 0) return null;
  const unitId = pick(ids, rngFor(run.seed, "recluta-campamento", parada.id));
  const maxRank = Math.max(...ctx.catalog.ranks.map((x) => x.rank));
  const rank = Math.min(parada.acto, maxRank);
  const def = ctx.catalog.units[unitId];
  const a: ArticuloMercado = {
    id: "recluta.campamento",
    texto: `${def?.name ?? unitId} · rango ${rank}`,
    descripcion: "",
    coste: {
      provisiones: ceilPrice(
        (unitCost(ctx.catalog, unitId, rank) ?? 0) * config.mercado.multPrecio,
      ),
      tramos: 0,
    },
    efectos: [],
    pideUnidad: false,
    disponible: true,
    motivo: null,
    tipo: "recluta",
    vendido: false,
    unidad: { unitId, rank },
    reliquiaId: null,
    ensenanza: null,
  };
  const motivo = availability(ctx, run, a);
  return { ...a, disponible: motivo === null, motivo };
}

// ── Encrucijada ─────────────────────────────────────────────────────────────────────────────────

function encounterStop(ctx: SendaCtx, run: RunState, parada: Parada): RunState {
  const config = effectiveConfig(ctx, run.ascension);
  if (config.encuentros.length === 0) return { ...run, fase: "mapa", pendiente: null };
  const rand = rngFor(run.seed, "encuentro", parada.id);
  const def = pick(config.encuentros, rand);
  const opciones = def.opciones.map((o) =>
    buildOption(
      ctx,
      run,
      o.id,
      o.texto,
      resolveVisible(ctx, run, o.efectos, rand),
      o.coste?.provisiones ?? 0,
    ),
  );
  return {
    ...run,
    fase: "encrucijada",
    pendiente: {
      fase: "encrucijada",
      paradaId: parada.id,
      encuentroId: def.id,
      texto: def.texto,
      opciones: withExit(ctx, run, opciones),
    },
  };
}

// ── Mal encuentro ───────────────────────────────────────────────────────────────────────────────

/** Lo que queda en curso mientras se resuelve un mal encuentro: la marcha o el descanso. */
export interface EnCurso {
  readonly tramos: number;
  readonly pagado: boolean;
  readonly cura: number;
  readonly coste: number;
  readonly comoAlto: boolean;
}

/**
 * Sorteo del mal encuentro de una marcha nocturna o de una acampada al raso (ESP-009 §4.2 y §4.6): con un solo
 * generador y en este orden, si sale, cuál, su unidad "azar" y sus ids "azar" visibles. Null si no sale.
 */
export function tryBadEncounter(
  ctx: SendaCtx,
  run: RunState,
  origen: "marcha" | "acampada",
  prob: number,
  destino: string | null,
  descanso: TipoDescanso | null,
  enCurso: EnCurso,
  ev: RunEvent[],
): RunState | null {
  const config = effectiveConfig(ctx, run.ascension);
  const tramo = originOf(run);
  const rand =
    origen === "marcha"
      ? rngFor(run.seed, "mal-encuentro", "marcha", tramo, destino ?? "")
      : rngFor(run.seed, "mal-encuentro", "acampada", tramo);
  const cands = config.malosEncuentros.lista.filter((m) => m.cuando.includes(origen));
  if (cands.length === 0 || !(rand() < prob)) return null;
  const def = pick(cands, rand);
  const usaAzar = def.opciones.some((o) => o.efectos.some((e) => "a" in e && e.a === "azar"));
  const unidadAzar = usaAzar ? pick([...run.compania].sort(byKey), rand).key : null;
  const opciones = def.opciones.map((o) =>
    buildOption(
      ctx,
      run,
      o.id,
      o.texto,
      resolveVisible(ctx, run, o.efectos, rand),
      o.coste?.provisiones ?? 0,
    ),
  );
  ev.push({ tipo: "malEncuentro", encuentroId: def.id, origen });
  return {
    ...run,
    malosEncuentrosActo: run.malosEncuentrosActo + 1,
    fase: "malEncuentro",
    pendiente: {
      fase: "malEncuentro",
      encuentroId: def.id,
      texto: def.texto,
      origen,
      destino,
      descanso,
      unidadAzar,
      opciones: withExit(ctx, run, opciones),
      enCurso,
    },
  };
}

// ── Descansos ───────────────────────────────────────────────────────────────────────────────────

const TEXTOS: Record<TipoDescanso, string> = {
  alto: "Hacer un alto",
  acamparAlba: "Acampar hasta el alba",
  acamparOcaso: "Acampar hasta el ocaso",
};

/** Un descanso con todo lo que la pantalla enseña (ESP-009 §4.6 «Descanso», §3.3 regla 9). */
export function restOption(
  ctx: SendaCtx,
  run: RunState,
  descanso: TipoDescanso,
  lugar: "raso" | "campamento",
): OpcionDescanso {
  const config = effectiveConfig(ctx, run.ascension);
  const d = config.descansos;
  const hasta =
    descanso === "alto"
      ? run.reloj + d.alto.tramos
      : nextSlotStart(config, run.reloj, descanso === "acamparAlba" ? "alba" : "ocaso");
  const comoAlto = descanso !== "alto" && hasta - run.reloj < d.acampar.minimoTramos;
  const esAlto = descanso === "alto" || comoAlto;
  const tarifa = esAlto ? d.alto : d.acampar;
  const coste = ceilPrice(
    tarifa.costePorUnidad *
      run.compania.length *
      d.multPrecio *
      relicFactor(ctx, run, "costeDescanso") *
      (lugar === "campamento" ? d.campamento.factorCoste : 1),
  );
  const pagado = run.provisiones >= coste;
  const me = config.malosEncuentros;
  const riesgo =
    lugar === "raso" &&
    !esAlto &&
    !relicEffects(ctx, run).some((e) => e.kind === "sinRiesgoAlRaso") &&
    run.malosEncuentrosActo < me.maxPorActo &&
    me.lista.some((m) => m.cuando.includes("acampada"))
      ? me.probAlRaso
      : 0;
  const usado = lugar === "raso" && run.descansoUsado;
  // DEC-124: el campamento tiene su propia cura; al raso, el descanso no cura si ya no cabe otra curación en el acto.
  const curaBase =
    lugar === "campamento" && d.campamento.cura
      ? esAlto
        ? d.campamento.cura.alto
        : d.campamento.cura.acampar
      : tarifa.cura;
  const cabe = lugar === "campamento" || healAllowed(ctx, run, "descanso");
  return {
    id: descanso,
    texto: TEXTOS[descanso],
    descripcion: "",
    coste: { provisiones: coste, tramos: hasta - run.reloj },
    efectos: [],
    pideUnidad: false,
    disponible: !usado,
    motivo: usado ? "DESCANSO_USADO" : null,
    descanso,
    hasta,
    comoAlto,
    pagado,
    cura: pagado && cabe ? curaBase * relicFactor(ctx, run, "curaDescanso") : 0,
    terminaVigilia: !esAlto && inVigil(ctx, run),
    riesgo,
  };
}

/** Entrenar en un campamento: `entrenar.tramos`, `ceil(coste × multPrecio)` y experiencia a la elegida. */
export function trainOption(ctx: SendaCtx, run: RunState): OpcionPendiente {
  const d = effectiveConfig(ctx, run.ascension).descansos;
  const t = d.campamento.entrenar;
  const o = buildOption(
    ctx,
    run,
    "entrenar",
    "Entrenar",
    [{ kind: "experiencia", cantidad: t.experiencia, a: "elegida" }],
    ceilPrice(t.coste * d.multPrecio),
  );
  return { ...o, coste: { ...o.coste, tramos: t.tramos } };
}

// ── Botín ───────────────────────────────────────────────────────────────────────────────────────

/** «Lo llevaba: <nombre de la unidad rival>» (ESP-010 §4.9). */
const llevaba = (ctx: SendaCtx, e: EnsenanzaDeRival): string =>
  `Lo llevaba: ${rivalCatalog(ctx).units[e.portador]?.name ?? e.portador}`;

/**
 * Oferta de botín tras una victoria (ESP-009 §4.6, paso 11). `candidatas` son las enseñanzas de rival de la parada
 * (`rivalTeachings`; ESP-012 §4.4, regla 13): la opción de enseñanza del botín es una de ellas con probabilidad
 * `ensenanzaDeRival.probBotin`, y la recompensa de élite y jefe añade la opción `trofeo` (subsemilla «trofeo»). Sin
 * candidatas, como en R2.
 */
export function lootOffer(
  ctx: SendaCtx,
  run: RunState,
  paradaId: string,
  origen: "batalla" | "elite" | "jefe",
  candidatas: readonly EnsenanzaDeRival[] = [],
): OpcionPendiente[] {
  const config = effectiveConfig(ctx, run.ascension);
  const rand = rngFor(run.seed, "botin", paradaId);
  const out: OpcionPendiente[] = [];
  // DEC-124: una opción de botín que cuenta como curación solo sale si aún cabe en el límite del acto.
  const tabla = config.botin.tabla.filter((t) => healAllowed(ctx, run, `botin.${t.id}`));
  const fromTabla = (n: number) => {
    for (let k = 0; k < n; k++) {
      const idx = pickWeightedIndex(
        tabla.map((t) => t.peso),
        rand,
      );
      const t = idx >= 0 ? tabla[idx] : undefined;
      if (!t) return;
      tabla.splice(idx, 1);
      const deRival =
        candidatas.length > 0 &&
        t.efectos.some((e) => e.kind === "ensenanza") &&
        rand() < config.rivales.ensenanzaDeRival.probBotin
          ? pick(candidatas, rand)
          : undefined;
      if (deRival) {
        const efecto = { kind: "ensenanza" as const, tipo: deRival.tipo, id: deRival.id };
        const nombre = `${t.name}: ${teachingName(ctx, run, deRival.id)}`;
        out.push(buildOption(ctx, run, t.id, nombre, [efecto], 0, llevaba(ctx, deRival)));
        continue;
      }
      const efectos = resolveVisible(ctx, run, t.efectos, rand);
      out.push(buildOption(ctx, run, t.id, t.name, efectos, 0, t.description));
    }
  };
  if (origen === "batalla") {
    fromTabla(config.botin.opciones);
    return out;
  }
  // Élite y jefe: reliquias y pactos no conseguidos; los que falten, de la tabla.
  const rec = origen === "elite" ? config.recompensaElite : config.recompensaJefe;
  let faltan = 0;
  for (const [clase, n] of [
    ["reliquia", rec.reliquias],
    ["pacto", rec.pactos],
  ] as const) {
    const libres = availableRelics(ctx, run, clase);
    for (let k = 0; k < n; k++) {
      if (libres.length === 0) {
        faltan++;
        continue;
      }
      const id = libres.splice(Math.floor(rand() * libres.length) % libres.length, 1)[0] as string;
      const def = config.reliquias.lista.find((x) => x.id === id);
      const efecto =
        clase === "reliquia" ? { kind: "reliquia" as const, id } : { kind: "pacto" as const, id };
      out.push(buildOption(ctx, run, id, def?.name ?? id, [efecto], 0, def?.description ?? ""));
    }
  }
  fromTabla(faltan);
  if (out.length > 0 && out.every((o) => relicClass(ctx, run, o.id) === "pacto")) fromTabla(1);
  // Trofeo (ESP-012 §4.4, regla 13): una enseñanza de rival de esta parada; sin candidatas, no hay.
  if (candidatas.length > 0) {
    const e = pick(candidatas, rngFor(run.seed, "trofeo", paradaId));
    const efecto = { kind: "ensenanza" as const, tipo: e.tipo, id: e.id };
    const texto = `Trofeo: ${teachingName(ctx, run, e.id)}`;
    out.push(buildOption(ctx, run, "trofeo", texto, [efecto], 0, llevaba(ctx, e)));
  }
  return out;
}

/** Acampar en una parada de campamento quita a cada unidad sus `quitaAflicciones` aflicciones más antiguas. */
export function removeAfflictionsAtCamp(ctx: SendaCtx, run: RunState, ev: RunEvent[]): RunState {
  const n = effectiveConfig(ctx, run.ascension).descansos.campamento.quitaAflicciones;
  let r = run;
  for (const u of [...run.compania].sort(byKey)) {
    for (let k = 0; k < n; k++) r = removeAffliction(ctx, r, u.key, undefined, "campamento", ev);
  }
  return r;
}
