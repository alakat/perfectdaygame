/**
 * Mercado de La Senda (ESP-008 §8.1, ESP-009 §4.6): reclutas, reliquias, enseñanzas, curar y quitar aflicción,
 * maldición y cicatriz. Todo precio con multiplicador redondea hacia arriba. DEC-057, DEC-060.
 */
import { unitCost } from "@perfectday/protocol";
import { unitMaxPv } from "./attrs";
import { effectiveConfig, relicFactor } from "./clock";
import { addProvisiones, byKey, unitOf, updateUnit } from "./core";
import {
  availableRelics,
  curses,
  gainRelic,
  loseRelic,
  recruit,
  recruitBlock,
  removeAffliction,
  removeScar,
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
  precio: number,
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
    coste: { provisiones: precio, minutos: 0 },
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

function availability(ctx: SendaCtx, run: RunState, a: ArticuloMercado): string | null {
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
  return articulos.map((a) => {
    const motivo = availability(ctx, run, a);
    return { ...a, disponible: motivo === null, motivo };
  });
}

/** Pendiente del mercado al entrar en la parada (subsemilla «mercado», paradaId). */
export function marketPending(ctx: SendaCtx, run: RunState, parada: Parada): Pendiente {
  const config = effectiveConfig(ctx, run.ascension);
  const m = config.mercado;
  const rand = rngFor(run.seed, "mercado", parada.id);
  const precio = (x: number) => ceilPrice(x * m.multPrecio);
  const out: ArticuloMercado[] = [];
  const acto = config.actos[parada.acto - 1]?.id ?? "marca";
  const ids = Object.keys(ctx.catalog.units).sort();
  for (let i = 0; i < m.reclutas.ofertas && ids.length > 0; i++) {
    const unitId = pick(ids, rand);
    const rangos = m.reclutas.rangos[acto];
    const rank = rangos && rangos.length > 0 ? pick(rangos, rand) : 1;
    const def = ctx.catalog.units[unitId];
    out.push(
      article(
        "recluta",
        `recluta.${i}`,
        `${def?.name ?? unitId} · rango ${rank}`,
        "",
        precio(unitCost(ctx.catalog, unitId, rank) ?? 0),
        { unidad: { unitId, rank } },
      ),
    );
  }
  const libres = availableRelics(ctx, run, "reliquia");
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
  for (let i = 0; i < m.ensenanzas.ofertas && ens.length > 0; i++) {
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
      ceilPrice(m.curar * m.multPrecio * relicFactor(ctx, run, "costeCurar")),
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
  return { fase: "mercado", paradaId: parada.id, articulos: refreshMarket(ctx, run, out) };
}

/** Acciones legales del mercado: una por combinación de artículo, unidad y objetivo. */
export function marketActions(ctx: SendaCtx, run: RunState): RunAction[] {
  const p = run.pendiente;
  if (p?.fase !== "mercado") return [];
  const out: RunAction[] = [];
  for (const a of p.articulos) {
    if (!a.disponible) continue;
    if (a.tipo === "quitarMaldicion") {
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
      if (a.ensenanza) r = teach(ctx, r, unidad as string, a.ensenanza.tipo, a.ensenanza.id, ev);
      break;
    default:
      break;
  }
  const vendido = a.tipo === "recluta" || a.tipo === "reliquia" || a.tipo === "ensenanza";
  const articulos = p.articulos.map((x) =>
    x.id === a.id ? { ...x, vendido: x.vendido || vendido } : x,
  );
  return finish({ ...r, pendiente: { ...p, articulos: refreshMarket(ctx, r, articulos) } }, ev);
}
