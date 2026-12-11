/**
 * A-09 (DEC-100, propuesta): detalle de la zona de peligro en una casilla. Quién llega, cuándo actúa (UT que faltan
 * y su puesto en la línea de tiempo) y, si hay a quién prever, cuánto quitaría. Las amenazas y el daño los da el
 * núcleo (threatsWithDamage: threatsAt + previewStrike, DEC-095); aquí solo se agrupan por unidad y se redactan.
 */
import type { Catalog, Side } from "@perfectday/content";
import {
  threatsWithDamage,
  unitAt,
  type Cell,
  type Intent,
  type MatchState,
  type ThreatDamage,
} from "@perfectday/rules-core";
import { cifraPrincipal, tramosBarra, type MarcaLetal } from "./prevision";

export interface FilaPeligro {
  readonly unitId: string;
  readonly nombre: string;
  /** UT que faltan para que actúe (0: actúa ahora). */
  readonly rel: number;
  /** Puesto en la línea de tiempo: 0 si es la activa; 1 la siguiente activación… */
  readonly puesto: number;
  readonly accion: string;
  /** Golpea desde donde está (true) o tiene que moverse antes. */
  readonly ahora: boolean;
  /** Ataque preparado ya en marcha contra esta casilla. */
  readonly enCola: boolean;
  /** UT en la que hace daño (≠ `rel` en un ataque preparado). */
  readonly impactoRel: number;
  /** Cifra prevista («9», o «5–9» con las reglas originales); null sin defensor. */
  readonly cifra: string | null;
  readonly letal: MarcaLetal;
  /** «actúa ahora», «actúa 2.º (en 5 UT)». */
  readonly cuando: string;
}

export interface PeligroCasilla {
  readonly celda: Cell;
  /** Unidad sobre la que se prevé el daño (la de la casilla o la activa si se moviera allí); null si ninguna. */
  readonly defensorId: string | null;
  readonly defensor: string | null;
  /** Una fila por unidad que amenaza (su acción más dañina), en el orden en que actúan. */
  readonly filas: readonly FilaPeligro[];
}

const nombreAccion = (catalog: Catalog, id: string) =>
  catalog.weapons[id]?.name ?? catalog.spells[id]?.name ?? id;

/** Puesto de la unidad en el orden de actuación (0 = activa). */
function puestoDe(state: MatchState, unitId: string): number {
  if (state.active?.unitId === unitId) return 0;
  const acts = state.stack.filter((a) => a.kind === "activation");
  const i = acts.findIndex((a) => a.unitId === unitId);
  return i < 0 ? acts.length + 1 : i + 1;
}

/**
 * Peligro en `celda` para el bando `lado`. El daño se prevé sobre la unidad propia que la ocupa o, si está vacía,
 * sobre `candidataId` (la unidad activa del jugador: «si me muevo aquí»).
 */
export function peligroEn(
  state: MatchState,
  catalog: Catalog,
  celda: Cell,
  lado: Side,
  candidataId: string | null,
): PeligroCasilla {
  const ocupa = unitAt(state, celda);
  const defensorId = ocupa ? (ocupa.side === lado ? ocupa.id : null) : candidataId;
  const ts = threatsWithDamage(state, catalog, celda, {
    side: lado,
    ...(defensorId ? { defenderId: defensorId } : {}),
  });
  const peso = (t: ThreatDamage) => (t.golpe ? t.golpe.max : 0);
  const mejor = new Map<string, ThreatDamage>();
  for (const t of ts) {
    const m = mejor.get(t.unitId);
    if (!m || peso(t) > peso(m) || (peso(t) === peso(m) && t.ahora && !m.ahora))
      mejor.set(t.unitId, t);
  }
  const filas = [...mejor.values()]
    .map((t): FilaPeligro => {
      const u = state.units[t.unitId];
      const rel = Math.max(0, t.ut - state.time);
      const puesto = puestoDe(state, t.unitId);
      const g = t.golpe;
      const letal: MarcaLetal = g && !g.cura ? tramosBarra(g).letal : "no";
      return {
        unitId: t.unitId,
        nombre: u?.name ?? t.unitId,
        rel,
        puesto,
        accion: nombreAccion(catalog, t.actionId),
        ahora: t.ahora,
        enCola: t.enCola,
        impactoRel: Math.max(0, t.utImpacto - state.time),
        cifra: g && g.max > 0 ? cifraPrincipal(g) : null,
        letal,
        cuando: t.enCola
          ? `impacta en ${Math.max(0, t.utImpacto - state.time)} UT`
          : puesto === 0
            ? "actúa ahora"
            : `actúa ${puesto}.º (en ${rel} UT)`,
      };
    })
    .sort((a, b) => a.rel - b.rel || a.puesto - b.puesto);
  return {
    celda,
    defensorId,
    defensor: defensorId ? (state.units[defensorId]?.name ?? defensorId) : null,
    filas,
  };
}

/**
 * DEC-120 (ola 5): en táctil no hay «señalar» (el detalle de la zona dependía del ratón). Con la zona encendida, qué
 * hace un toque en `celda` (`tocada`: la casilla cuyo detalle ya se enseña; `intent`: lo que haría el toque):
 * «ver» enseña el detalle de esa casilla; «cerrar» lo quita (segundo toque en una casilla sin acción); «seguir»: el
 * toque sigue su curso (mover tras ver el peligro del destino, o el pronóstico de un arma, que manda, DEC-100).
 */
export function toquePeligro(
  zona: boolean,
  tocada: Cell | null,
  celda: Cell,
  intent: Intent | null,
): "ver" | "cerrar" | "seguir" {
  if (!zona) return "seguir";
  if (intent && (intent.type === "Attack" || intent.type === "Cast")) return "seguir";
  const misma = tocada !== null && tocada[0] === celda[0] && tocada[1] === celda[1];
  if (intent) return misma ? "seguir" : "ver";
  return misma ? "cerrar" : "ver";
}
