/**
 * D-5 (DEC-098, propuesta): intención enemiga para la pantalla de combate. El núcleo de la IA dice qué hará cada
 * rival (planIntent: la misma decisión que tomará) y el núcleo de reglas cuánto quita (previewStrike); aquí solo se
 * convierte en textos y cifras para la línea de tiempo y la marca del tablero (DEC-079: la interfaz no recalcula).
 * Solo contra la IA: en una partida en línea contra una persona no se calcula (no se sabe qué hará).
 */
import type { Catalog, Side } from "@perfectday/content";
import {
  planIntents,
  type Evaluator,
  type IntencionRival,
  type TipoIntencion,
} from "@perfectday/ai";
import type { Cell, MatchState } from "@perfectday/rules-core";
import { cifraPrincipal, tramosBarra, type MarcaLetal } from "./prevision";

export interface IntencionVista {
  readonly unitId: string;
  readonly nombre: string;
  readonly lado: Side;
  readonly tipo: TipoIntencion;
  /** UT en la que actuará y cuántas UT faltan. */
  readonly ut: number;
  readonly rel: number;
  readonly mueveA: Cell | null;
  readonly objetivoId: string | null;
  readonly objetivoNombre: string | null;
  readonly objetivoCelda: Cell | null;
  readonly accion: string | null;
  /** Cifra del golpe o la cura («9», o «5–9» con las reglas originales); null si no actúa sobre nadie. */
  readonly cifra: string | null;
  readonly letal: MarcaLetal;
  /** El golpe es crítico (con v2, condicional y conocido de antemano). */
  readonly critico: boolean;
  /** Frase completa para el tooltip y el lector de pantalla. */
  readonly texto: string;
}

/**
 * Malla de la previsión de las intenciones con las reglas originales (con v2 no hay tiradas y no cuenta). Pequeña a
 * propósito: el contraataque es un nudo anidado (malla² × malla²) y con 10 bloqueaba la pantalla varios segundos.
 */
export const MALLA_INTENCION = 4;

function vista(state: MatchState, catalog: Catalog, i: IntencionRival): IntencionVista {
  const u = state.units[i.unitId];
  const nombre = u?.name ?? i.unitId;
  const obj = i.objetivoId ? state.units[i.objetivoId] : undefined;
  const g = i.prevision?.objetivo ?? null;
  const accion = i.actionId
    ? (catalog.weapons[i.actionId]?.name ?? catalog.spells[i.actionId]?.name ?? i.actionId)
    : null;
  const letal: MarcaLetal = g && !g.cura ? tramosBarra(g).letal : "no";
  const cifra = g && g.max > 0 ? cifraPrincipal(g) : null;
  const critico = !!g && !g.cura && g.criticoPor.length > 0;
  const rel = Math.max(0, i.ut - state.time);
  const cuando = rel === 0 ? "ahora" : `en ${rel} UT`;
  const mueve = i.mueveA ? "se acercará y " : "";
  let texto: string;
  switch (i.tipo) {
    case "golpe":
      texto = `${nombre} (${cuando}) ${mueve}golpeará a ${obj?.name ?? "una casilla"} con ${accion ?? "su arma"}${
        cifra ? `: −${cifra} PV` : ""
      }${critico ? " (crítico)" : ""}${letal === "seguro" ? ", lo derriba" : letal === "posible" ? ", puede derribarlo" : ""}`;
      break;
    case "cura":
      texto = `${nombre} (${cuando}) ${mueve}curará a ${obj?.name ?? "un aliado"}${cifra ? `: +${cifra} PV` : ""}`;
      break;
    case "hechizo":
      texto = `${nombre} (${cuando}) ${mueve}lanzará ${accion ?? "un hechizo"} sobre ${obj?.name ?? "una casilla"}`;
      break;
    case "acercarse":
      texto = `${nombre} (${cuando}) se acercará: no llega a golpear a nadie`;
      break;
    default:
      texto = `${nombre} (${cuando}) esperará: no tiene a quién golpear`;
  }
  return {
    unitId: i.unitId,
    nombre,
    lado: u?.side ?? "B",
    tipo: i.tipo,
    ut: i.ut,
    rel,
    mueveA: i.mueveA,
    objetivoId: i.objetivoId,
    objetivoNombre: obj?.name ?? null,
    objetivoCelda: i.objetivo,
    accion,
    cifra,
    letal,
    critico,
    texto,
  };
}

/** Intenciones de los bandos de la IA, en el orden en que actuarán. */
export function intencionesVista(
  state: MatchState,
  catalog: Catalog,
  iaPorBando: Partial<Record<Side, readonly Evaluator[]>>,
): readonly IntencionVista[] {
  return planIntents(state, catalog, iaPorBando, { malla: MALLA_INTENCION }).map((i) =>
    vista(state, catalog, i),
  );
}

export interface AmenazaObjetivo {
  readonly objetivoId: string;
  readonly celda: Cell;
  /** Rivales que irán a por él, en orden de actuación. */
  readonly de: readonly IntencionVista[];
  /** La peor marca letal de todos ellos. */
  readonly letal: MarcaLetal;
}

/** Objetivos amenazados (golpes, no curas ni hechizos sin daño), para la marca del tablero. */
export function objetivosAmenazados(
  state: MatchState,
  intenciones: readonly IntencionVista[],
): readonly AmenazaObjetivo[] {
  const por = new Map<string, IntencionVista[]>();
  for (const i of intenciones) {
    if (i.tipo !== "golpe" || !i.objetivoId) continue;
    const l = por.get(i.objetivoId) ?? [];
    l.push(i);
    por.set(i.objetivoId, l);
  }
  const peso = { no: 0, posible: 1, seguro: 2 } as const;
  return [...por.entries()].flatMap(([id, de]) => {
    const u = state.units[id];
    if (!u?.alive) return [];
    const letal = de.reduce<MarcaLetal>((m, i) => (peso[i.letal] > peso[m] ? i.letal : m), "no");
    return [{ objetivoId: id, celda: u.pos, de, letal }];
  });
}
