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
  /**
   * PV del golpe según la previsión del núcleo: extremos (`min`, `max`) y lo normal (`p10`, `p90`); con v2 son la
   * misma cifra. null si no quita PV (cura, hechizo sin daño, acercarse, esperar).
   */
  readonly golpe: {
    readonly min: number;
    readonly max: number;
    readonly p10: number;
    readonly p90: number;
    /**
     * DEC-122: vida del objetivo cuando el rival actúe, según el núcleo (ya descuenta su veneno y lo que la pila
     * resuelva antes). Sin dato, la de ahora.
     */
    readonly pv?: number;
  } | null;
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
    case "cae":
      // DEC-122: lo que la pila resuelve antes de su turno (su veneno) lo derriba.
      texto = `${nombre} (${cuando}) caerá antes de actuar`;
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
    golpe:
      g && !g.cura && g.max > 0
        ? { min: g.min, max: g.max, p10: g.tipico.p10, p90: g.tipico.p90, pv: g.pv }
        : null,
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

/** D-5 (DEC-098): pastilla sobre el rival que actuará: a quién irá y cuánto le quitará. */
export interface MarcaRival {
  readonly unitId: string;
  /** Casilla del rival (donde está ahora). */
  readonly celda: Cell;
  readonly objetivoId: string;
  /** Nombre del objetivo; con nombres repetidos en su bando, con su número («Soldado 2»). */
  readonly objetivo: string;
  /** Daño de este rival recortado a la vida que le quede al objetivo cuando actúe; null si ya habrá caído. */
  readonly cifra: string | null;
  /** Este golpe lo derriba seguro, puede derribarlo (v1) o no. */
  readonly letal: MarcaLetal;
  /** Un rival anterior ya lo derriba seguro: este no llega a golpearle. */
  readonly yaCaida: boolean;
  /** Texto de la pastilla: «→ Asesino −6», «→ Asesino (cae antes)». */
  readonly texto: string;
  /** Frase completa (tooltip y lector de pantalla). */
  readonly frase: string;
}

const banda = (a: number, b: number) => {
  const [x, y] = [Math.round(a), Math.round(b)];
  return x === y ? String(x) : `${Math.min(x, y)}–${Math.max(x, y)}`;
};

/** Nombre de la unidad con su número si otra viva de su bando se llama igual («Soldado 2»). */
export function nombreDistinto(state: MatchState, unitId: string): string {
  const u = state.units[unitId];
  if (!u) return unitId;
  const iguales = state.unitOrder
    .map((id) => state.units[id])
    .filter((x) => !!x && x.alive && x.side === u.side && x.name === u.name);
  if (iguales.length < 2) return u.name;
  return `${u.name} ${iguales.findIndex((x) => x?.id === u.id) + 1}`;
}

/**
 * Pastillas de intención sobre los rivales que van a golpear (DEC-098; solo presentación de cifras del núcleo). En
 * orden de actuación se lleva la vida que le quedará a cada objetivo: cada golpe se recorta a ella (nunca «−135»
 * sobre 60) y se resta su mínimo seguro; si un rival anterior ya lo derriba seguro, el siguiente lo dice
 * sin cifra («(cae antes)»). Con v2 la cifra es exacta; con v1, la banda de lo normal (p10–p90) y la calavera con «?» si solo puede
 * derribarlo. Límite: cada golpe se prevé con el estado de ahora (el anterior no se aplica a sus modificadores).
 * DEC-122: la vida de partida es la que el núcleo prevé para el objetivo al actuar el rival (su veneno ya restado);
 * a ella se le resta lo que le quitan los rivales anteriores.
 */
export function marcasDeRivales(
  state: MatchState,
  intenciones: readonly IntencionVista[],
): readonly MarcaRival[] {
  // Daño seguro que ya le quitan los rivales anteriores, por objetivo.
  const recibido = new Map<string, number>();
  const out: MarcaRival[] = [];
  for (const i of intenciones) {
    const atacante = state.units[i.unitId];
    const obj = i.objetivoId ? state.units[i.objetivoId] : undefined;
    if (i.tipo !== "golpe" || !i.golpe || !atacante?.alive || !obj?.alive) continue;
    const g = i.golpe;
    const pv = Math.max(
      0,
      (g.pv ?? Math.max(0, obj.maxPv - obj.damage)) - (recibido.get(obj.id) ?? 0),
    );
    const objetivo = nombreDistinto(state, obj.id);
    if (pv <= 0) {
      out.push({
        unitId: i.unitId,
        celda: atacante.pos,
        objetivoId: obj.id,
        objetivo,
        cifra: null,
        letal: "no",
        yaCaida: true,
        texto: `→ ${objetivo} (cae antes)`,
        frase: `${i.texto}; pero ${objetivo} cae antes con otro rival`,
      });
      continue;
    }
    const letal: MarcaLetal = g.min >= pv ? "seguro" : g.max >= pv ? "posible" : "no";
    const cifra = banda(Math.min(pv, g.p10), Math.min(pv, g.p90));
    recibido.set(obj.id, (recibido.get(obj.id) ?? 0) + Math.min(pv, g.min));
    out.push({
      unitId: i.unitId,
      celda: atacante.pos,
      objetivoId: obj.id,
      objetivo,
      cifra,
      letal,
      yaCaida: false,
      texto: `→ ${objetivo} −${cifra}`,
      frase: i.texto,
    });
  }
  return out;
}
