/**
 * Entrada en las paradas (ESP-009 §3.4 «Entrada en una parada», §4.6): combate (rival, mapa, luz, modificador y
 * ajustes), encrucijada, campamento y mercado; botín; descansos y malos encuentros. DEC-058, DEC-059, DEC-060,
 * DEC-061.
 */
import { ATTRS, type Attr, type Luz, type TipoDescanso } from "@perfectday/content";
import { autoDeploy, deployableCells, unitCost } from "@perfectday/protocol";
import { companyAttrs, rivalAttrs, unitMaxPv } from "./attrs";
import {
  effectiveConfig,
  inVigil,
  lightAt,
  nextMinuteOfDay,
  relicEffects,
  relicFactor,
} from "./clock";
import { byKey, initialPv } from "./core";
import {
  availableRelics,
  buildOption,
  relicClass,
  removeAffliction,
  resolveVisible,
  withExit,
} from "./effects";
import { marketPending } from "./market";
import { generateRival } from "./rival";
import { pick, pickWeightedIndex, rngFor, subSeed } from "./rng";
import type {
  AjusteAtributo,
  OpcionDescanso,
  OpcionPendiente,
  Parada,
  Pendiente,
  RunEvent,
  RunState,
  SendaCtx,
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
    case "campamento":
      return {
        ...r,
        fase: "campamento",
        pendiente: {
          fase: "campamento",
          paradaId: parada.id,
          descansos: (["alto", "acamparAlba", "acamparOcaso"] as const).map((d) =>
            restOption(ctx, r, d, "campamento"),
          ),
          entrenar: trainOption(ctx, r),
        },
      };
    case "mercado":
      return { ...r, fase: "mercado", pendiente: marketPending(ctx, r, parada) };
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

function combatStop(ctx: SendaCtx, run: RunState, parada: Parada): RunState {
  if (parada.tipo !== "batalla" && parada.tipo !== "elite" && parada.tipo !== "jefe") return run;
  const config = effectiveConfig(ctx, run.ascension);
  const reloj = run.reloj;
  const luz: Luz = lightAt(config, reloj);
  const modificador = battleModifier(ctx, run, parada);
  let r: RunState = { ...run, modificadorSiguiente: null };
  const base = generateRival(ctx, r, parada, reloj);
  // «Refuerzos»: la unidad de menor unitCost a ese rango (en empate, el menor id), aunque supere el presupuesto.
  const mod = config.modificadores.find((m) => m.id === modificador);
  const extra: { unitId: string; rank: number }[] = [];
  for (const e of mod?.efectos ?? []) {
    if (e.kind !== "refuerzo") continue;
    const ids = Object.keys(ctx.catalog.units).sort(
      (a, b) =>
        (unitCost(ctx.catalog, a, e.rank) ?? Infinity) -
          (unitCost(ctx.catalog, b, e.rank) ?? Infinity) || a.localeCompare(b),
    );
    const id = ids[0];
    if (id !== undefined)
      for (let k = 0; k < e.unidades; k++) extra.push({ unitId: id, rank: e.rank });
  }
  const rival = { ...base, units: [...base.units, ...extra] };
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
  r = { ...r, fase: "despliegue", pendiente };
  return r;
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
  readonly minutos: number;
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
      ? run.reloj + d.alto.minutos
      : nextMinuteOfDay(
          run.reloj,
          descanso === "acamparAlba" ? d.acampar.hastaAlba : d.acampar.hastaOcaso,
        );
  const comoAlto = descanso !== "alto" && hasta - run.reloj < d.acampar.minimoMinutos;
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
  return {
    id: descanso,
    texto: TEXTOS[descanso],
    descripcion: "",
    coste: { provisiones: coste, minutos: hasta - run.reloj },
    efectos: [],
    pideUnidad: false,
    disponible: !usado,
    motivo: usado ? "DESCANSO_USADO" : null,
    descanso,
    hasta,
    comoAlto,
    pagado,
    cura: pagado ? tarifa.cura * relicFactor(ctx, run, "curaDescanso") : 0,
    terminaVigilia: !esAlto && inVigil(ctx, run),
    riesgo,
  };
}

/** Entrenar en un campamento: `entrenar.minutos`, `ceil(coste × multPrecio)` y galones a la elegida. */
export function trainOption(ctx: SendaCtx, run: RunState): OpcionPendiente {
  const d = effectiveConfig(ctx, run.ascension).descansos;
  const t = d.campamento.entrenar;
  const o = buildOption(
    ctx,
    run,
    "entrenar",
    "Entrenar",
    [{ kind: "galones", cantidad: t.galones, a: "elegida" }],
    ceilPrice(t.coste * d.multPrecio),
  );
  return { ...o, coste: { ...o.coste, minutos: t.minutos } };
}

// ── Botín ───────────────────────────────────────────────────────────────────────────────────────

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
