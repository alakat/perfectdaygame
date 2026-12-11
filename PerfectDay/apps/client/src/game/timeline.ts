/**
 * Línea de tiempo horizontal del combate (DEC-077; ESP-011 §5.1; BRIEF-V2-U, reglas cerradas 1 a 4).
 * Modelo puro sobre la pila de activación del núcleo (`nextEntries`): no calcula un orden propio. El eje
 * va en UT relativas a «ahora» (de +0 a `escala`); las fichas que coinciden en una UT y un carril se
 * colocan una al lado de otra (grupo con corchete) y lo que no cabe antes del final del eje pasa a
 * «más tarde». Las posiciones horizontales salen ya resueltas, en UT relativas (borde izquierdo).
 * DEC-048: el fantasma de la línea de tiempo predictiva (y su banda si el arma tiene preparación).
 */
import type { Catalog, Side } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import type { CostAction, CostBarView } from "./costBar";
import type { TimelineForecast } from "./forecast";
import { nextEntries, type StackKind } from "./stackView";
import { unitLabel } from "./combatLog";
import type { IntencionVista, MarcaRival } from "./intenciones"; // P-14, DEC-098

/** UT relativas que abarca el eje (regla cerrada 2). */
export const ESCALA_TL = 30;

export type CarrilTL = "arriba" | "abajo";
export type TipoFichaTL = StackKind | "activa";

export interface FichaTL {
  /** Id del suceso de la pila, o «activa» para quien actúa ahora. */
  readonly id: string;
  /** Orden de actuación: 1 = quien actúa ahora. */
  readonly orden: number;
  /** Posición en la pila del núcleo (−1 para la activación en curso). */
  readonly indice: number;
  readonly tipo: TipoFichaTL;
  /** Unidad de la partida («A1») y su id de catálogo (para el retrato). */
  readonly unitId: string;
  readonly catalogId: string;
  readonly lado: Side;
  readonly carril: CarrilTL;
  /** Nombre de la unidad con su id de partida. */
  readonly etiqueta: string;
  /** Detalle del suceso (de `nextEntries`). */
  readonly detalle: string;
  /** Glifo de texto del suceso (de `nextEntries`); solo como texto oculto, no como icono. */
  readonly glifo: string;
  /** UT de la partida y UT relativa a «ahora». */
  readonly ut: number;
  readonly rel: number;
  /** Borde izquierdo en UT relativas, o null si va a «más tarde». */
  readonly x: number | null;
  /** Se ha desplazado a la derecha de su marca para no pisar a la anterior. */
  readonly desplazada: boolean;
  /** Ataque preparado: unidad objetivo (de la partida y de catálogo). */
  readonly objetivoId: string | null;
  readonly objetivoCatalogId: string | null;
}

export interface GrupoTL {
  readonly ut: number;
  readonly rel: number;
  readonly carril: CarrilTL;
  /** Ids de las fichas, en orden de actuación. */
  readonly fichas: readonly string[];
  /** Borde izquierdo y ancho del grupo, en UT relativas. */
  readonly x: number;
  readonly ancho: number;
}

export interface BandaTL {
  readonly id: string;
  readonly unitId: string;
  readonly carril: CarrilTL;
  readonly objetivoId: string | null;
  readonly arma: string;
  /** UT de la partida en que empezó la preparación y en que impacta. */
  readonly inicio: number;
  readonly impacto: number;
  /** Tramo visible en UT relativas, recortado a [0, escala]. */
  readonly desde: number;
  readonly hasta: number;
  /** La preparación empezó antes de «ahora»: la banda nace en el borde izquierdo. */
  readonly naceAntes: boolean;
  /** El impacto cae después del final del eje. */
  readonly sigue: boolean;
  readonly fantasma: boolean;
}

export interface FantasmaTL {
  readonly unitId: string;
  readonly catalogId: string;
  readonly lado: Side;
  readonly carril: CarrilTL;
  readonly ut: number;
  readonly rel: number;
  /** Borde izquierdo en UT relativas, o null si cae más allá del eje. */
  readonly x: number | null;
  readonly indice: number;
  readonly puesto: number;
  readonly de: number;
}

export interface TimelineModel {
  /** UT de la partida que el eje rotula como «+0». */
  readonly ahora: number;
  /** UT de la partida del final del eje (ahora + escala). */
  readonly fin: number;
  readonly escala: number;
  /** Ancho de una ficha en UT relativas (el que se usó para colocarlas). */
  readonly anchoFicha: number;
  /** Fichas sobre el eje, en orden de actuación. */
  readonly fichas: readonly FichaTL[];
  /** Grupos de dos o más fichas en la misma UT y carril (regla cerrada 3). */
  readonly grupos: readonly GrupoTL[];
  readonly bandas: readonly BandaTL[];
  /** Fichas que no caben antes del final del eje, en orden de actuación. */
  readonly masTarde: readonly FichaTL[];
  readonly fantasma: FantasmaTL | null;
  readonly terminada: boolean;
}

/** Fantasma de DEC-048: puesto previsto y, si el arma tiene preparación, su inicio e impacto. */
export type FantasmaEntrada = TimelineForecast & {
  readonly preparacion?: { readonly inicio: number; readonly impacto: number } | null;
};

export interface OpcionesTL {
  /** Bando del carril de arriba: el del jugador local (en hot-seat, el A). */
  readonly ladoArriba?: Side;
  /** Ancho de una ficha en UT relativas (el componente lo deduce de los píxeles). */
  readonly anchoFicha?: number;
  /** Separación entre grupos consecutivos, en UT relativas. */
  readonly separacion?: number;
  readonly escala?: number;
}

interface Bruta {
  readonly id: string;
  readonly indice: number;
  readonly tipo: TipoFichaTL;
  readonly unitId: string;
  readonly etiqueta: string;
  readonly detalle: string;
  readonly glifo: string;
  readonly ut: number;
  readonly objetivoId: string | null;
}

const GLIFO_ACTIVA = "▶";

/** Modelo de la línea de tiempo (U1-02 y U1-03). */
export function timelineModel(
  state: MatchState,
  catalog: Catalog,
  ghost: FantasmaEntrada | null,
  opts: OpcionesTL = {},
): TimelineModel {
  const escala = opts.escala ?? ESCALA_TL;
  const ancho = opts.anchoFicha ?? 2.4;
  const sep = opts.separacion ?? ancho * 0.12;
  const arriba = opts.ladoArriba ?? "A";
  const ahora = state.time;
  const vacio = (terminada: boolean): TimelineModel => ({
    ahora,
    fin: ahora + escala,
    escala,
    anchoFicha: ancho,
    fichas: [],
    grupos: [],
    bandas: [],
    masTarde: [],
    fantasma: null,
    terminada,
  });
  if (state.status === "ended") return vacio(true);
  if (state.status !== "playing") return vacio(false);

  const brutas: Bruta[] = [];
  if (state.active)
    brutas.push({
      id: "activa",
      indice: -1,
      tipo: "activa",
      unitId: state.active.unitId,
      etiqueta: unitLabel(state, state.active.unitId),
      detalle: "actúa ahora",
      glifo: GLIFO_ACTIVA,
      ut: ahora,
      objetivoId: null,
    });
  // Regla cerrada 1: exactamente las entradas de la pila del núcleo, en su orden.
  nextEntries(state, catalog, state.stack.length).forEach((e, i) => {
    const acc = state.stack[i];
    brutas.push({
      id: e.id,
      indice: i,
      tipo: e.kind,
      unitId: e.unitId,
      etiqueta: e.label,
      detalle: e.detail,
      glifo: e.icon,
      ut: e.ut,
      objetivoId: acc?.kind === "preparedAttack" ? acc.targetId : null,
    });
  });

  const carrilDe = (unitId: string): CarrilTL =>
    (state.units[unitId]?.side ?? "A") === arriba ? "arriba" : "abajo";
  const catalogoDe = (unitId: string) => state.units[unitId]?.unitId ?? "";

  // Colocación por carril: grupos de misma UT, lado a lado, sin pisar al grupo anterior.
  const pos = new Map<string, { x: number | null; desplazada: boolean }>();
  const grupos: GrupoTL[] = [];
  for (const carril of ["arriba", "abajo"] as const) {
    const delCarril = brutas.filter((b) => carrilDe(b.unitId) === carril);
    let cursor = -Infinity;
    let desbordado = false;
    for (let i = 0; i < delCarril.length;) {
      const ut = delCarril[i]?.ut ?? 0;
      let j = i;
      while (j < delCarril.length && delCarril[j]?.ut === ut) j++;
      const miembros = delCarril.slice(i, j);
      i = j;
      const rel = ut - ahora;
      const x = Math.max(rel, cursor);
      const anchoGrupo = miembros.length * ancho;
      // El grupo cabe si su última ficha empieza antes del final del eje; si no, entero a «más tarde».
      // (Con margen de redondeo: x + n·a − a puede pasar de 30 por coma flotante; DEC-084.)
      if (desbordado || rel > escala || x + (miembros.length - 1) * ancho > escala + 1e-9) {
        desbordado = true;
        for (const m of miembros) pos.set(m.id, { x: null, desplazada: false });
        continue;
      }
      miembros.forEach((m, k) => pos.set(m.id, { x: x + k * ancho, desplazada: x > rel }));
      if (miembros.length > 1)
        grupos.push({ ut, rel, carril, fichas: miembros.map((m) => m.id), x, ancho: anchoGrupo });
      cursor = x + anchoGrupo + sep;
    }
  }

  const todas: FichaTL[] = brutas.map((b, k) => {
    const p = pos.get(b.id) ?? { x: null, desplazada: false };
    return {
      id: b.id,
      orden: k + 1,
      indice: b.indice,
      tipo: b.tipo,
      unitId: b.unitId,
      catalogId: catalogoDe(b.unitId),
      lado: state.units[b.unitId]?.side ?? "A",
      carril: carrilDe(b.unitId),
      etiqueta: b.etiqueta,
      detalle: b.detalle,
      glifo: b.glifo,
      ut: b.ut,
      rel: b.ut - ahora,
      x: p.x,
      desplazada: p.desplazada,
      objetivoId: b.objetivoId,
      objetivoCatalogId: b.objetivoId ? catalogoDe(b.objetivoId) || null : null,
    };
  });

  // Regla cerrada 4: banda desde el inicio de la preparación hasta el impacto. El impacto es la UT del
  // suceso; el inicio, el impacto menos la preparación del arma (rules-core lo encola así).
  const bandas: BandaTL[] = [];
  for (const acc of state.stack) {
    if (acc.kind !== "preparedAttack") continue;
    const arma = catalog.weapons[acc.actionId];
    const inicio = acc.ut - (arma?.preparationUt ?? 0);
    bandas.push(
      banda(`banda-${acc.id}`, acc.unitId, carrilDe(acc.unitId), acc.targetId, inicio, acc.ut, {
        ahora,
        escala,
        arma: arma?.name ?? acc.actionId,
        fantasma: false,
      }),
    );
  }

  let fantasma: FantasmaTL | null = null;
  if (ghost && state.units[ghost.unitId]) {
    const rel = ghost.nextUt - ahora;
    fantasma = {
      unitId: ghost.unitId,
      catalogId: catalogoDe(ghost.unitId),
      lado: state.units[ghost.unitId]?.side ?? "A",
      carril: carrilDe(ghost.unitId),
      ut: ghost.nextUt,
      rel,
      x: rel <= escala ? rel : null,
      indice: ghost.index,
      puesto: ghost.place,
      de: ghost.of,
    };
    const p = ghost.preparacion;
    if (p)
      bandas.push(
        banda("banda-fantasma", ghost.unitId, carrilDe(ghost.unitId), null, p.inicio, p.impacto, {
          ahora,
          escala,
          arma: "",
          fantasma: true,
        }),
      );
  }

  return {
    ahora,
    fin: ahora + escala,
    escala,
    anchoFicha: ancho,
    fichas: todas.filter((f) => f.x !== null),
    grupos,
    bandas,
    masTarde: todas.filter((f) => f.x === null),
    fantasma,
    terminada: false,
  };
}

function banda(
  id: string,
  unitId: string,
  carril: CarrilTL,
  objetivoId: string | null,
  inicio: number,
  impacto: number,
  o: { ahora: number; escala: number; arma: string; fantasma: boolean },
): BandaTL {
  return {
    id,
    unitId,
    carril,
    objetivoId,
    arma: o.arma,
    inicio,
    impacto,
    desde: Math.min(o.escala, Math.max(0, inicio - o.ahora)),
    hasta: Math.min(o.escala, Math.max(0, impacto - o.ahora)),
    naceAntes: inicio < o.ahora,
    sigue: impacto - o.ahora > o.escala,
    fantasma: o.fantasma,
  };
}

/** «dentro de N UT (+N)» (regla cerrada 2). */
export function dentroDe(rel: number): string {
  return `dentro de ${rel} UT (+${rel})`;
}

/**
 * Preparación del fantasma (U1-03): si la acción previsualizada es un arma con preparación, la
 * preparación empieza al terminar lo ya gastado de la activación y golpea tras `preparationUt`, igual
 * que la encola rules-core (inicio + tiempo de activación + preparación).
 */
export function preparacionFantasma(
  catalog: Catalog,
  accion: CostAction | null,
  view: CostBarView | null,
): { readonly inicio: number; readonly impacto: number } | null {
  if (!view || view.preview === null || accion?.kind !== "arma") return null;
  const prep = catalog.weapons[accion.actionId]?.preparationUt ?? 0;
  if (prep <= 0) return null;
  const inicio = view.startedAt + view.spent;
  return { inicio, impacto: inicio + prep };
}

/** Qué anula un ataque preparado (rules-core: objetivo fuera de alcance o muerto, atacante muerto). */
export const ANULA_PREPARADO =
  "Se anula si el objetivo sale del alcance del arma o si el atacante o el objetivo caen antes.";

/** Una entrada de la lista ordenada accesible de la línea de tiempo (U3-01; ESP-011 §7). */
export interface EntradaAccesibleTL {
  /** Id de la ficha del modelo. */
  readonly id: string;
  readonly orden: number;
  readonly texto: string;
}

/**
 * Lista ordenada accesible de la línea de tiempo (U3-01; ESP-011 §7): todas las fichas del modelo (eje y
 * «más tarde») en orden de actuación, con su frase para el lector de pantalla, p. ej. «Orden 4: Goliat B1
 * rival, ataque preparado, impacta en UT 14 sobre Elvira A1». «rival» marca las unidades del carril de
 * abajo (el bando que no es el del jugador local).
 */
export function listaAccesibleTL(
  m: TimelineModel,
  state: MatchState,
  avisos?: ReadonlyMap<string, string>,
): EntradaAccesibleTL[] {
  const nombre = (unitId: string, carril: CarrilTL) =>
    `${unitLabel(state, unitId)}${carril === "abajo" ? " rival" : ""}`;
  return [...m.fichas, ...m.masTarde]
    .sort((a, b) => a.orden - b.orden)
    .map((f) => {
      const quien = nombre(f.unitId, f.carril);
      const cuando = `en UT ${f.ut}, ${dentroDe(f.rel)}`;
      let que: string;
      switch (f.tipo) {
        case "activa":
          que = `actúa ahora (UT ${f.ut})`;
          break;
        case "activacion":
          que = `activación ${cuando}`;
          break;
        case "ataque-preparado": {
          const obj = f.objetivoId
            ? ` sobre ${nombre(f.objetivoId, carrilDeUnidad(state, f.objetivoId, f))}`
            : "";
          que = `ataque preparado, impacta en UT ${f.ut}${obj}`;
          break;
        }
        case "tick":
          que = `efecto de estado ${cuando}: ${f.detalle}`;
          break;
        default:
          que = `fin de estado ${cuando}: ${f.detalle}`;
      }
      const aviso = avisos?.get(f.unitId);
      return {
        id: f.id,
        orden: f.orden,
        texto: `Orden ${f.orden}: ${quien}, ${que}${aviso ? `; aviso: ${aviso}` : ""}`,
      };
    });
}

/** Carril del objetivo de un ataque preparado: el contrario al del atacante si es enemigo. */
function carrilDeUnidad(state: MatchState, unitId: string, atacante: FichaTL): CarrilTL {
  const lado = state.units[unitId]?.side;
  if (lado === undefined || lado === atacante.lado) return atacante.carril;
  return atacante.carril === "arriba" ? "abajo" : "arriba";
}

/**
 * P-14 (DEC-102, propuesta): modelo de la COLA DE TURNOS. El mismo `timelineModel`, sin geometría de eje (fichas
 * de ancho 0): todo lo que actúa hasta +`escala` UT va en la lista y lo de después, a «más tarde».
 */
export function modeloCola(
  state: MatchState,
  catalog: Catalog,
  ghost: FantasmaEntrada | null,
  ladoArriba: Side = "A",
): TimelineModel {
  return timelineModel(state, catalog, ghost, { ladoArriba, anchoFicha: 0, separacion: 0 });
}

/** Una fila de la cola de turnos: un suceso de la pila o la sombra de la acción señalada (DEC-048). */
export type FilaCola =
  | { readonly tipo: "ficha"; readonly f: FichaTL; readonly tarde: boolean }
  | { readonly tipo: "fantasma"; readonly g: FantasmaTL; readonly tarde: boolean };

/**
 * P-14: filas de la cola en orden de actuación. La sombra de la acción señalada va justo antes del primer suceso de
 * la pila que quedaría detrás de ella (`indice` del pronóstico: cuántos sucesos de la pila irían antes), nunca antes
 * de quien actúa ahora; tras +escala UT, a «más tarde».
 */
export function filasCola(m: TimelineModel): readonly FilaCola[] {
  const fichas = [...m.fichas, ...m.masTarde].sort((a, b) => a.orden - b.orden);
  const out: FilaCola[] = fichas.map((f) => ({ tipo: "ficha", f, tarde: f.x === null }));
  const g = m.fantasma;
  if (!g) return out;
  const fila: FilaCola = { tipo: "fantasma", g, tarde: g.x === null };
  const k = out.findIndex((x) => x.tipo === "ficha" && x.f.indice >= g.indice);
  if (k < 0) out.push(fila);
  else
    out.splice(
      Math.max(k, out[0]?.tipo === "ficha" && out[0].f.tipo === "activa" ? 1 : 0),
      0,
      fila,
    );
  return out;
}

/** P-14: cuándo, como cifra clara: «AHORA», «ahora» (misma UT) o «en 9 UT». */
export function textoCuando(f: Pick<FichaTL, "tipo" | "rel">): string {
  if (f.tipo === "activa") return "AHORA";
  return f.rel <= 0 ? "ahora" : `en ${f.rel} UT`;
}

/**
 * P-14 (DEC-098): la intención del rival en su fila, en corto. Si golpea, el MISMO texto que la pastilla del tablero
 * («→ Asesino −6», daño recortado a la vida restante; «→ Asesino (cae antes)»); si no, lo que hará en dos palabras.
 */
export function textoIntencionFila(
  i: Pick<IntencionVista, "tipo" | "objetivoNombre" | "cifra" | "accion">,
  marca?: Pick<MarcaRival, "texto">,
): string {
  if (marca) return marca.texto;
  const obj = i.objetivoNombre ?? "";
  switch (i.tipo) {
    case "golpe":
      return `→ ${obj}${i.cifra ? ` −${i.cifra}` : ""}`;
    case "cura":
      return `→ ${obj}${i.cifra ? ` +${i.cifra}` : ""} (cura)`;
    case "hechizo":
      return `→ ${obj}: ${i.accion ?? "hechizo"}`;
    case "acercarse":
      return "se acerca";
    case "cae":
      return "cae antes de actuar"; // DEC-122
    default:
      return "espera";
  }
}
