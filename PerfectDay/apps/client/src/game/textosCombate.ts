/**
 * Ola 6 (hallazgos de combate): fichero de textos del combate. Solo frases; las cifras salen del núcleo o de la
 * configuración y aquí no se recalcula ninguna regla (DEC-079).
 * - A-12: qué hace cada terreno (del catálogo: coste de movimiento y si es transitable; DEC-014, sin línea de visión
 *   ni cobertura).
 * - A-13: en qué se diferencian Esperar y Terminar y qué se juega en «¡A por ellos!» (`activationEndUt`, `chargeOdds`).
 * - A-14: sin jerga: los bandos por su color, los rechazos en palabras del jugador y ningún código ni coordenada.
 */
import type { Catalog, GameMap, Side, Terrain } from "@perfectday/content";
import type { ChargeOdds } from "@perfectday/rules-core";

// ── A-14: bandos y rechazos ──────────────────────────────────────────────────────────────────────

/** Color de cada bando en la interfaz (DEC-084: propio azul, rival rojo; el bando A es el azul). */
export const COLOR_BANDO: Readonly<Record<Side, string>> = { A: "azul", B: "rojo" };

/** «bando azul» / «bando rojo»: así se nombra un bando en cualquier texto (nunca «bando A/B»). */
export const nombreBando = (s: Side): string => `bando ${COLOR_BANDO[s]}`;

/** Motivo de un rechazo del núcleo en palabras del jugador (el código va solo en `data-motivo`). */
const MOTIVO_RECHAZO: Readonly<Record<string, string>> = {
  ACCION_INVALIDA: "Esa unidad no puede hacer esa acción.",
  CASILLA_OCUPADA: "Esa casilla está ocupada.",
  FUERA_DEL_CAMPO: "Esa casilla está fuera del tablero.",
  FUERA_DE_ALCANCE: "No llega: esa casilla está fuera de su alcance.",
  INTENCION_INVALIDA: "No se ha entendido la orden.",
  MAX_INTENTOS: "Ya no quedan intentos de «¡A por ellos!» en esta activación.",
  NO_ES_SU_ACTIVACION: "No es el turno de esa unidad.",
  OBJETIVO_INVALIDO: "Ese objetivo no vale para esta acción.",
  PARTIDA_TERMINADA: "La partida ya ha terminado.",
  PM_INSUFICIENTES: "No le quedan PM suficientes.",
  SIN_ACTIVACION: "Ahora no hay ninguna unidad actuando.",
  UNIDAD_INEXISTENTE: "Esa unidad ya no está en el tablero.",
};

/** Jerga que no debe llegar al jugador: coordenadas, ids del catálogo, códigos y ids de la partida («A1»). */
const JERGA =
  /\(\d+,\s*\d+\)|\b(state|unit|weapon|spell|terrain)\.[a-z_]+|\b[A-Z]{2,}_[A-Z_]+\b|\b[AB]\d+\b/;

/**
 * A-14: texto del aviso de una orden rechazada. Los motivos del núcleo, en palabras del jugador; los de otras fuentes
 * (puzles, servidor) ya vienen en palabras y se enseñan tal cual si no llevan jerga; si no, uno genérico. El código
 * no se enseña nunca.
 */
export function textoRechazo(reason: string, message = ""): string {
  const conocido = MOTIVO_RECHAZO[reason];
  if (conocido) return conocido;
  const m = message.trim();
  if (m && !JERGA.test(m)) return m.charAt(0).toUpperCase() + m.slice(1);
  return "No se ha podido hacer esa acción.";
}

/**
 * A-14: causa de una muerte en palabras. El núcleo da «combate», «hechizo», «ataque preparado» o «estado <id>»; el
 * estado se nombra por su nombre del catálogo («por Envenenado»), nunca por su id.
 */
export function causaMuerte(cause: string, catalog: Catalog): string {
  if (cause.startsWith("estado")) {
    const id = cause.slice("estado".length).trim();
    const nombre = catalog.states[id]?.name;
    return nombre ? `por ${nombre}` : "por un estado alterado";
  }
  switch (cause) {
    case "combate":
      return "en combate";
    case "hechizo":
      return "por un hechizo";
    case "ataque preparado":
      return "por un ataque preparado";
    default:
      return "";
  }
}

// ── A-12: terrenos ───────────────────────────────────────────────────────────────────────────────

export interface TerrenoVisto {
  readonly id: string;
  readonly nombre: string;
  readonly transitable: boolean;
  readonly coste: number;
  /** Una frase: qué hace al moverse por él. */
  readonly efecto: string;
  /** Lo que NO hace (DEC-014): no tapa ni protege. */
  readonly nota: string;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** A-12: qué hace un terreno, con su coste de movimiento del catálogo; el más barato hace de referencia. */
export function describirTerreno(catalog: Catalog, id: string): TerrenoVisto | null {
  const t: Terrain | undefined = catalog.terrains[id];
  if (!t) return null;
  const transitables = Object.values(catalog.terrains).filter((x) => x.passable);
  const minimo = Math.min(...transitables.map((x) => x.moveCost));
  const referencia = transitables.find((x) => x.moveCost === minimo && x.id !== t.id);
  const efecto = !t.passable
    ? "No se puede entrar ni cruzar."
    : t.moveCost === minimo
      ? `Transitable: entrar cuesta ${plural(t.moveCost, "punto", "puntos")} de movimiento${referencia ? `, lo mismo que una casilla de ${referencia.name.toLowerCase()}` : ""}.`
      : `Transitable pero lento: entrar cuesta ${plural(t.moveCost, "punto", "puntos")} de movimiento.`;
  return {
    id: t.id,
    nombre: t.name,
    transitable: t.passable,
    coste: t.moveCost,
    efecto,
    nota: "No tapa ni protege: solo cambia el movimiento.",
  };
}

/** A-12: terrenos que aparecen en el mapa, en el orden del catálogo, para la leyenda del tablero. */
export function terrenosDelMapa(catalog: Catalog, map: GameMap): readonly TerrenoVisto[] {
  const enMapa = new Set(map.terrain.flat());
  return Object.keys(catalog.terrains)
    .filter((id) => enMapa.has(id))
    .map((id) => describirTerreno(catalog, id))
    .filter((t): t is TerrenoVisto => t !== null);
}

// ── A-13: Esperar, Terminar y «¡A por ellos!» ────────────────────────────────────────────────────

/** Detalle corto y explicación de Esperar con las UT que suma y las totales de la activación (del núcleo). */
export function textoEsperar(suma: number, total: number): { detalle: string; ayuda: string } {
  return {
    detalle: `suma ${suma} UT`,
    ayuda:
      `Esperar suma ${suma} UT a lo que ya has gastado y acaba la activación (en total ${total} UT). ` +
      "Úsalo para dejar pasar a otros sin hacer nada: cuanto más gastas, más tarde vuelves a actuar.",
  };
}

/**
 * Detalle corto y explicación de Terminar. `gastado`: UT ya gastadas en la activación; `total`: las que tendrá al
 * terminar (del núcleo). Sin haber hecho nada, Terminar cuesta lo mismo que Esperar.
 */
export function textoTerminar(gastado: number, total: number): { detalle: string; ayuda: string } {
  return gastado > 0
    ? {
        detalle: "no suma UT",
        ayuda:
          `Terminar acaba la activación sin sumar nada: se queda en las ${total} UT que ya has gastado. ` +
          "Esperar, en cambio, sumaría su coste. Úsalo cuando ya has hecho lo que querías.",
      }
    : {
        detalle: "sin actuar: como Esperar",
        ayuda:
          `Aún no has hecho nada: Terminar cuesta lo mismo que Esperar (${total} UT). ` +
          "Si ya hubieras movido o actuado, Terminar no sumaría nada y Esperar sí.",
      };
}

const pct = (p: number) => `${Math.round(p * 100)} %`;

/** Detalle corto y explicación de «¡A por ellos!» con la previsión del núcleo; null si no quedan intentos. */
export function textoCargar(o: ChargeOdds | null): { detalle: string; ayuda: string } | null {
  if (!o) return null;
  const pasos = plural(o.pasos, "paso extra", "pasos extra");
  return {
    detalle: `${pct(o.probabilidad)}: ${pasos}`,
    ayuda:
      `Intento ${o.intento} de ${o.maxIntentos}: ${pct(o.probabilidad)} de acertar. ` +
      `Si sale, ganas ${pasos} gratis a una casilla pegada (arriba, abajo, izquierda o derecha) y sigues actuando. ` +
      `Si falla, la activación acaba con ${o.utSiFalla} UT. Cada intento es menos probable que el anterior.`,
  };
}
