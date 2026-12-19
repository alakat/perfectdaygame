/**
 * Mercado de La Senda (ESP-008 §8.1, ESP-009 §4.6): reclutas, reliquias, enseñanzas, curar y quitar aflicción,
 * maldición y cicatriz; plazas de despliegue (DEC-069) y reclutas mínimos con muerte permanente (DEC-080). Todo
 * precio con multiplicador redondea hacia arriba. DEC-057, DEC-060.
 */
import { unitCost } from "@perfectday/protocol";
import { unitAffinity, unitMaxPv } from "./attrs";
import { effectiveConfig, relicFactor } from "./clock";
import { addProvisiones, byKey, unitOf, updateUnit } from "./core";
import {
  availableRelics,
  relicPool,
  TIERS_SORTEO,
  curses,
  gainRelic,
  loseRelic,
  recruit,
  recruitBlock,
  removeAffliction,
  removeScar,
  rivalTeaching,
  teach,
  teachBlock,
  teachingName,
  teachingPool,
  TIPOS_ENSENANZA,
} from "./effects";
import { pick, rngFor } from "./rng";
import {
  fail,
  type ArticuloMercado,
  type OfertaPlaza,
  type Parada,
  type Pendiente,
  type RunAction,
  type RunEvent,
  type RunResult,
  type RunState,
  type RunUnit,
  type SendaCtx,
} from "./types";

const ceilPrice = (x: number): number => Math.ceil(x - 1e-9);
type Tipo = ArticuloMercado["tipo"];

function article(
  tipo: Tipo,
  id: string,
  texto: string,
  descripcion: string,
  precioBase: number,
  extra: {
    unidad?: ArticuloMercado["unidad"];
    reliquiaId?: string | null;
    ensenanza?: ArticuloMercado["ensenanza"];
  } = {},
): ArticuloMercado {
  return {
    id,
    texto,
    descripcion,
    coste: { provisiones: ceilPrice(precioBase), tramos: 0 },
    efectos: [],
    pideUnidad:
      tipo === "curar" ||
      tipo === "quitarAfliccion" ||
      tipo === "quitarCicatriz" ||
      tipo === "ensenanza",
    disponible: true,
    motivo: null,
    tipo,
    vendido: false,
    unidad: extra.unidad ?? null,
    reliquiaId: extra.reliquiaId ?? null,
    ensenanza: extra.ensenanza ?? null,
    // DEC-149: la plaza no guarda base: `withSlot` la rehace con `slotOffer` en cada refresco.
    ...(tipo === "plaza" ? {} : { precioBase }),
  };
}

/** Unidades a las que sirve un artículo que pide unidad. */
export function marketTargets(ctx: SendaCtx, run: RunState, a: ArticuloMercado): RunUnit[] {
  const units = [...run.compania].sort(byKey);
  if (a.tipo === "curar") return units.filter((u) => u.pv < unitMaxPv(ctx, run, u.key));
  if (a.tipo === "quitarAfliccion") return units.filter((u) => u.aflicciones.length > 0);
  if (a.tipo === "quitarCicatriz") return units.filter((u) => u.cicatrices.length > 0);
  if (a.tipo === "ensenanza" && a.ensenanza) {
    const tipo = a.ensenanza.tipo;
    return units.filter((u) => teachBlock(ctx, run, u, tipo) === null);
  }
  return [];
}

/** Motivo por el que no se puede comprar un artículo ahora, o null. */
export function availability(ctx: SendaCtx, run: RunState, a: ArticuloMercado): string | null {
  if (a.tipo === "plaza") return slotOffer(ctx, run).motivo;
  if (a.vendido) return "ARTICULO_VENDIDO";
  if (run.provisiones < a.coste.provisiones) return "PROVISIONES_INSUFICIENTES";
  if (a.tipo === "recluta" && a.unidad) return recruitBlock(ctx, run, a.unidad.unitId);
  if (a.tipo === "reliquia" && a.reliquiaId) {
    return availableRelics(ctx, run, "reliquia").includes(a.reliquiaId) ? null : "SIN_RELIQUIAS";
  }
  if (a.tipo === "quitarMaldicion") return curses(ctx, run).length > 0 ? null : "OBJETIVO_INVALIDO";
  if (a.pideUnidad && marketTargets(ctx, run, a).length === 0)
    return a.tipo === "ensenanza" ? "ACCIONES_MAXIMAS" : "OBJETIVO_INVALIDO";
  return null;
}

/** Recalcula la disponibilidad de los artículos con el estado actual. */
export function refreshMarket(
  ctx: SendaCtx,
  run: RunState,
  articulos: readonly ArticuloMercado[],
): ArticuloMercado[] {
  // DEC-149: el precio del mercado es vivo: `precioMercado` se aplica sobre `precioBase` con las reliquias de ahora
  // (lo vendido conserva lo que costó).
  const f = relicFactor(ctx, run, "precioMercado");
  return articulos.map((x) => {
    const a =
      x.precioBase === undefined || x.vendido
        ? x
        : { ...x, coste: { ...x.coste, provisiones: ceilPrice(x.precioBase * f) } };
    const motivo = availability(ctx, run, a);
    return { ...a, disponible: motivo === null, motivo };
  });
}

/** Pendiente del mercado al entrar en la parada (subsemilla «mercado», paradaId). */
/**
 * Afinidad mayoritaria de la compañía: la más repetida; en empate, la de la unidad de menor key entre las empatadas.
 * Sin unidades, null.
 */
export function majorityAffinity(ctx: SendaCtx, run: RunState): string | null {
  const cuenta = new Map<string, number>();
  const orden = [...run.compania].sort((a, b) => Number(a.key.slice(1)) - Number(b.key.slice(1)));
  for (const u of orden) {
    const a = unitAffinity(ctx, u.unitId).afinidad;
    cuenta.set(a, (cuenta.get(a) ?? 0) + 1);
  }
  let mejor: string | null = null;
  for (const [a, n] of cuenta) if (mejor === null || n > (cuenta.get(mejor) ?? 0)) mejor = a;
  return mejor;
}

/** Precio en el mercado de un recluta de esa unidad y ese rango: su coste por el multiplicador de precio, hacia arriba. */
export function recruitPrice(ctx: SendaCtx, run: RunState, unitId: string, rank: number): number {
  const m = effectiveConfig(ctx, run.ascension).mercado;
  return ceilPrice(
    (unitCost(ctx.catalog, unitId, rank) ?? 0) *
      m.multPrecio *
      relicFactor(ctx, run, "precioMercado"),
  ); // DEC-141
}

/**
 * Recluta tipo (petición de C para «¿potenciar o añadir?», N3-01): la unidad del rival tipo (`rivales.rivalTipo`, un
 * soldado) a rango 1, con el precio que tendría en el mercado de esta senda (`recruitPrice`). Informativo: no es una
 * oferta y no depende de la parada.
 */
export function typicalRecruit(
  ctx: SendaCtx,
  run: RunState,
): { readonly unitId: string; readonly rank: number; readonly precio: number } {
  const unitId = effectiveConfig(ctx, run.ascension).rivales.rivalTipo;
  return { unitId, rank: 1, precio: recruitPrice(ctx, run, unitId, 1) };
}

export function marketPending(ctx: SendaCtx, run: RunState, parada: Parada): Pendiente {
  const config = effectiveConfig(ctx, run.ascension);
  const m = config.mercado;
  const rand = rngFor(run.seed, "mercado", parada.id);
  // DEC-141, DEC-149: los efectos `precioMercado` (Sello del barón, Arca de la capataz) multiplican todo lo que se
  // compra en el mercado. Cada artículo guarda su `precioBase` y `refreshMarket` (al final) pone el precio vivo.
  const precio = (x: number) => x * m.multPrecio;
  const out: ArticuloMercado[] = [];
  const acto = config.actos[parada.acto - 1]?.id ?? "marca";
  const ids = Object.keys(ctx.catalog.units).sort();
  // Con muerte permanente, al menos `reclutasMinMercado` reclutas (DEC-080).
  const reclutas = run.muertePermanente
    ? Math.max(m.reclutas.ofertas, config.modos.muertePermanente.reclutasMinMercado)
    : m.reclutas.ofertas;
  // Al menos una oferta de afinidad distinta a la mayoritaria de la compañía (ESP-010 §6.2, N2-11): si el sorteo
  // no la trae, la última oferta se sortea entre las unidades de otra afinidad.
  const mayoritaria = majorityAffinity(ctx, run);
  const otras = ids.filter((id) => unitAffinity(ctx, id).afinidad !== mayoritaria);
  const elegidas = Array.from({ length: ids.length > 0 ? reclutas : 0 }, () => pick(ids, rand));
  const ultima = elegidas.length - 1;
  if (
    ultima >= 0 &&
    otras.length > 0 &&
    elegidas.every((id) => unitAffinity(ctx, id).afinidad === mayoritaria)
  ) {
    elegidas[ultima] = pick(otras, rngFor(run.seed, "mercado-afinidad", parada.id));
  }
  for (let i = 0; i < elegidas.length; i++) {
    const unitId = elegidas[i] as string;
    const rangos = m.reclutas.rangos[acto];
    const rank = rangos && rangos.length > 0 ? pick(rangos, rand) : 1;
    const def = ctx.catalog.units[unitId];
    out.push(
      article(
        "recluta",
        `recluta.${i}`,
        `${def?.name ?? unitId} · rango ${rank}`,
        "",
        (unitCost(ctx.catalog, unitId, rank) ?? 0) * m.multPrecio,
        { unidad: { unitId, rank } },
      ),
    );
  }
  const libres = relicPool(ctx, run, { clase: "reliquia", tiers: TIERS_SORTEO }); // DEC-141
  for (let i = 0; i < m.reliquias.ofertas && libres.length > 0; i++) {
    const id = libres.splice(Math.floor(rand() * libres.length) % libres.length, 1)[0] as string;
    const base =
      m.reliquias.precioMin +
      Math.floor(rand() * (m.reliquias.precioMax - m.reliquias.precioMin + 1));
    const def = config.reliquias.lista.find((r) => r.id === id);
    out.push(
      article("reliquia", `reliquia.${id}`, def?.name ?? id, def?.description ?? "", precio(base), {
        reliquiaId: id,
      }),
    );
  }
  // Enseñanzas (R3): sorteadas sin repetir entre todas; las de luz cuestan `recargoLuz` más (ESP-008 §8.1).
  const ens = TIPOS_ENSENANZA.flatMap((tipo) =>
    teachingPool(ctx, run, tipo).map((id) => ({ tipo, id })),
  );
  const deLuz = new Set(config.ensenanzas.deLuz.map((d) => d.id));
  // Enseñanza de rival (ESP-012 §4.4, regla 13): desde el acto `actoMercado`, una de las ofertas sale de las vistas
  // en esta senda, al precio de su tipo más su `recargo`.
  let ofertasEns = m.ensenanzas.ofertas;
  const vistas = run.ensenanzasVistas.flatMap((id) => {
    const e = rivalTeaching(ctx, run, id);
    return e ? [e] : [];
  });
  if (
    ofertasEns > 0 &&
    parada.acto >= config.rivales.ensenanzaDeRival.actoMercado &&
    vistas.length > 0
  ) {
    const e = pick(vistas, rand);
    out.push(
      article(
        "ensenanza",
        `ensenanza.${e.id}`,
        teachingName(ctx, run, e.id),
        "",
        precio(m.ensenanzas[e.tipo] + e.recargo),
        { ensenanza: { tipo: e.tipo, id: e.id } },
      ),
    );
    ofertasEns--;
  }
  for (let i = 0; i < ofertasEns && ens.length > 0; i++) {
    const e = ens.splice(Math.floor(rand() * ens.length) % ens.length, 1)[0];
    if (!e) break;
    const base = m.ensenanzas[e.tipo] + (deLuz.has(e.id) ? m.ensenanzas.recargoLuz : 0);
    out.push(
      article("ensenanza", `ensenanza.${e.id}`, teachingName(ctx, run, e.id), "", precio(base), {
        ensenanza: e,
      }),
    );
  }
  out.push(
    article(
      "curar",
      "curar",
      "Curar del todo a una unidad",
      "",
      m.curar * m.multPrecio * relicFactor(ctx, run, "costeCurar"),
    ),
    article(
      "quitarAfliccion",
      "quitarAfliccion",
      "Quitar una aflicción",
      "",
      precio(m.quitarAfliccion),
    ),
    article(
      "quitarMaldicion",
      "quitarMaldicion",
      "Quitar una maldición",
      "",
      precio(m.quitarMaldicion),
    ),
    article(
      "quitarCicatriz",
      "quitarCicatriz",
      "Quitar una cicatriz",
      "",
      precio(m.quitarCicatriz),
    ),
  );
  return {
    fase: "mercado",
    paradaId: parada.id,
    articulos: refreshMarket(ctx, run, withSlot(ctx, run, out)),
  };
}

export { relicPool };

// ── Plazas de despliegue (DEC-069, ESP-012 §4.4 regla 6) ────────────────────────────────────────

/** Oferta de la siguiente plaza: número, precio y si se puede comprar ahora (fase, tope y provisiones). */
export function slotOffer(ctx: SendaCtx, run: RunState): OfertaPlaza {
  const c = effectiveConfig(ctx, run.ascension).compania;
  const base = c.preciosPlaza[run.plazas - c.plazasIniciales];
  const siguiente = run.plazas < c.plazasMax && base !== undefined ? run.plazas + 1 : null;
  // DEC-141, DEC-149: `precioMercado` solo rebaja la plaza del mercado, no la del campamento.
  const f = run.fase === "mercado" ? relicFactor(ctx, run, "precioMercado") : 1;
  const precio = siguiente === null ? null : ceilPrice((base ?? 0) * c.multPrecioPlaza * f);
  const motivo =
    run.fase !== "mercado" && run.fase !== "campamento"
      ? "FASE_INCORRECTA"
      : siguiente === null || precio === null
        ? "PLAZAS_MAXIMAS"
        : run.provisiones < precio
          ? "PROVISIONES_INSUFICIENTES"
          : null;
  const precios: { plaza: number; precio: number }[] = [];
  for (let n = run.plazas + 1; n <= c.plazasMax; n++) {
    const b = c.preciosPlaza[n - 1 - c.plazasIniciales];
    if (b !== undefined) precios.push({ plaza: n, precio: ceilPrice(b * c.multPrecioPlaza * f) });
  }
  return { siguiente, precio, disponible: motivo === null, motivo, precios };
}

/** Artículo «plaza» del mercado (id "plaza"; no se marca vendido: se regenera con el precio siguiente). */
function slotArticle(ctx: SendaCtx, run: RunState): ArticuloMercado | null {
  const o = slotOffer(ctx, run);
  if (o.siguiente === null || o.precio === null) return null;
  return article("plaza", "plaza", `Plaza de despliegue ${o.siguiente}`, "", o.precio);
}

/** Pone, cambia o quita el artículo «plaza» de una lista de artículos. */
function withSlot(
  ctx: SendaCtx,
  run: RunState,
  articulos: readonly ArticuloMercado[],
): ArticuloMercado[] {
  const plaza = slotArticle(ctx, run);
  const sin = articulos.filter((a) => a.tipo !== "plaza");
  return plaza ? [...sin, plaza] : sin;
}

/** Oferta de plaza del campamento como opción (null con el máximo). */
export function slotOption(ctx: SendaCtx, run: RunState): ArticuloMercado | null {
  const a = slotArticle(ctx, run);
  if (!a) return null;
  const motivo = availability(ctx, run, a);
  return { ...a, disponible: motivo === null, motivo };
}

/** Compra la siguiente plaza en el mercado o el campamento (ESP-012 §4.4, regla 6). Solo cambia el estado. */
export function buySlot(
  ctx: SendaCtx,
  run: RunState,
  ev: RunEvent[],
): { readonly ok: true; readonly run: RunState } | { readonly ok: false; readonly code: string } {
  const o = slotOffer(ctx, run);
  if (!o.disponible || o.precio === null || o.siguiente === null) {
    return { ok: false, code: o.motivo ?? "FASE_INCORRECTA" };
  }
  let r = addProvisiones(run, -o.precio, "plaza", ev);
  r = { ...r, plazas: o.siguiente };
  const lugar = run.fase === "mercado" ? "mercado" : "campamento";
  ev.push({ tipo: "plazaComprada", plazas: r.plazas, precio: o.precio, lugar });
  const p = r.pendiente;
  if (p?.fase === "mercado") {
    r = {
      ...r,
      pendiente: { ...p, articulos: refreshMarket(ctx, r, withSlot(ctx, r, p.articulos)) },
    };
  } else if (p?.fase === "campamento") {
    const recluta = p.recluta ? (refreshMarket(ctx, r, [p.recluta])[0] ?? null) : null;
    r = { ...r, pendiente: { ...p, plaza: slotOption(ctx, r), recluta } };
  }
  return { ok: true, run: r };
}

/** Acciones legales del mercado: una por combinación de artículo, unidad y objetivo. */
export function marketActions(ctx: SendaCtx, run: RunState): RunAction[] {
  const p = run.pendiente;
  if (p?.fase !== "mercado") return [];
  const out: RunAction[] = [];
  for (const a of p.articulos) {
    if (!a.disponible) continue;
    // La plaza solo se ofrece como `comprarPlaza` (regla cerrada 14 del carril N).
    if (a.tipo === "plaza") out.push({ type: "comprarPlaza" });
    else if (a.tipo === "quitarMaldicion") {
      for (const id of [...new Set(curses(ctx, run))])
        out.push({ type: "comprar", articuloId: a.id, objetivo: id });
    } else if (a.tipo === "quitarAfliccion") {
      for (const u of marketTargets(ctx, run, a))
        for (const id of [...new Set(u.aflicciones.map((x) => x.id))])
          out.push({ type: "comprar", articuloId: a.id, unidad: u.key, objetivo: id });
    } else if (a.pideUnidad) {
      for (const u of marketTargets(ctx, run, a))
        out.push({ type: "comprar", articuloId: a.id, unidad: u.key });
    } else out.push({ type: "comprar", articuloId: a.id });
  }
  return [...out, { type: "salirDelMercado" }];
}

/** Compra de un artículo (ESP-009 §3.2 `comprar`). Errores como valores. */
export function buy(
  ctx: SendaCtx,
  run: RunState,
  action: Extract<RunAction, { type: "comprar" }>,
  finish: (run: RunState, ev: RunEvent[]) => RunResult,
): RunResult {
  const p = run.pendiente;
  if (p?.fase !== "mercado") return fail("FASE_INCORRECTA", "no hay mercado");
  const a = p.articulos.find((x) => x.id === action.articuloId);
  if (!a) return fail("OPCION_DESCONOCIDA", `artículo desconocido: ${action.articuloId}`);
  if (a.tipo === "plaza") {
    if (action.unidad !== undefined) return fail("UNIDAD_DESCONOCIDA", "la plaza no pide unidad");
    if (action.objetivo !== undefined)
      return fail("OBJETIVO_INVALIDO", "la plaza no lleva objetivo");
    const ev: RunEvent[] = [];
    const r = buySlot(ctx, run, ev);
    return r.ok ? finish(r.run, ev) : fail(r.code, "no se puede comprar la plaza");
  }
  if (!a.disponible) return fail(a.motivo ?? "OPCION_DESCONOCIDA", `${a.id} no está disponible`);
  const { unidad, objetivo } = action;
  if (a.pideUnidad) {
    if (unidad === undefined) return fail("FALTA_UNIDAD", `${a.id} pide una unidad`);
    if (!unitOf(run, unidad)) return fail("UNIDAD_DESCONOCIDA", `unidad desconocida: ${unidad}`);
    if (!marketTargets(ctx, run, a).some((u) => u.key === unidad)) {
      if (a.tipo === "ensenanza")
        return fail("ACCIONES_MAXIMAS", `${unidad} ya tiene el máximo de acciones`);
      return fail("OBJETIVO_INVALIDO", `${a.id} no sirve para ${unidad}`);
    }
  } else if (unidad !== undefined) {
    return fail("UNIDAD_DESCONOCIDA", `${a.id} no pide unidad`);
  }
  const conObjetivo = a.tipo === "quitarAfliccion" || a.tipo === "quitarMaldicion";
  if (conObjetivo) {
    const validos =
      a.tipo === "quitarMaldicion"
        ? curses(ctx, run)
        : (unitOf(run, unidad ?? "")?.aflicciones.map((x) => x.id) ?? []);
    if (objetivo === undefined || !validos.includes(objetivo))
      return fail("OBJETIVO_INVALIDO", `objetivo no válido: ${String(objetivo)}`);
  } else if (objetivo !== undefined) {
    return fail("OBJETIVO_INVALIDO", `${a.id} no lleva objetivo`);
  }
  const ev: RunEvent[] = [];
  let r = addProvisiones(run, -a.coste.provisiones, "mercado", ev);
  ev.push({ tipo: "compra", paradaId: p.paradaId, articuloId: a.id, precio: a.coste.provisiones });
  switch (a.tipo) {
    case "recluta":
      if (a.unidad)
        r = recruit(ctx, r, a.unidad, 0, rngFor(r.seed, "mercado", p.paradaId, a.id), a.id, ev);
      break;
    case "reliquia":
      if (a.reliquiaId) r = gainRelic(ctx, r, a.reliquiaId, ev);
      break;
    case "curar": {
      const k = unidad as string;
      const max = unitMaxPv(ctx, r, k);
      const u = unitOf(r, k);
      if (u && u.pv < max) {
        ev.push({ tipo: "pvCambiados", unidad: k, delta: max - u.pv, pv: max, causa: "cura" });
        r = updateUnit(r, k, (x) => ({ ...x, pv: max }));
      }
      break;
    }
    case "quitarAfliccion":
      r = removeAffliction(ctx, r, unidad as string, objetivo, "mercado", ev);
      break;
    case "quitarMaldicion":
      r = loseRelic(ctx, r, objetivo as string, "mercado", ev);
      break;
    case "quitarCicatriz":
      r = removeScar(ctx, r, unidad as string, ev);
      break;
    case "ensenanza":
      if (a.ensenanza)
        r = teach(ctx, r, unidad as string, a.ensenanza.tipo, a.ensenanza.id, "mercado", ev);
      break;
    default:
      break;
  }
  const vendido = a.tipo === "recluta" || a.tipo === "reliquia" || a.tipo === "ensenanza";
  const articulos = p.articulos.map((x) =>
    x.id === a.id ? { ...x, vendido: x.vendido || vendido } : x,
  );
  return finish(
    { ...r, pendiente: { ...p, articulos: refreshMarket(ctx, r, withSlot(ctx, r, articulos)) } },
    ev,
  );
}
