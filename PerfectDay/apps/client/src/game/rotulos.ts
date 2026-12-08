/**
 * A-08 y P-11: rótulos flotantes del tablero para los sucesos que antes no enseñaban nada (lanzar un hechizo, ganar
 * o perder un estado, cargar un ataque preparado, descargarlo o que no golpee). Función pura (como `feedback.ts`):
 * el tablero Phaser solo la dibuja. Los textos salen de los eventos y del catálogo; aquí no se calcula ninguna regla
 * (DEC-079).
 */
import type { Catalog } from "@perfectday/content";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";
import { estadoNombrado, motivoPreparadoFallido } from "./combatLog";

export type RotuloTipo =
  | "hechizo"
  | "estado-aplicado"
  | "estado-perdido"
  | "carga"
  | "preparado-impacta"
  | "preparado-falla";

export interface Rotulo {
  readonly tipo: RotuloTipo;
  /** Unidad sobre la que flota. */
  readonly unitId: string;
  readonly texto: string;
  /** Segunda línea, más pequeña (el motivo del fallo). */
  readonly detalle?: string;
  /** Estado que se gana o se pierde (su icono acompaña al rótulo). */
  readonly stateId?: string;
  /** El estado mejora a quien lo lleva (verde) o lo empeora (rojo). */
  readonly mejora?: boolean;
}

/** Color de cada rótulo (nunca es lo único que lo distingue: siempre va con su texto). */
export const COLOR_ROTULO: Readonly<Record<RotuloTipo, string>> = {
  hechizo: "#d9c2ff",
  "estado-aplicado": "#ff9a8f",
  "estado-perdido": "#d6dbe4",
  carga: "#ffb45e",
  "preparado-impacta": "#ffd84d",
  "preparado-falla": "#c3cad6",
};

const arma = (catalog: Catalog, id: string | undefined) =>
  id === undefined ? "Ataque preparado" : (catalog.weapons[id]?.name ?? id);

/**
 * Rótulo de un evento, o null si el evento no lleva ninguno. `state` es el estado ANTES del lote de eventos (el que
 * el tablero está enseñando): de él salen los nombres y, en el disparo de un preparado, el suceso de la pila.
 */
export function rotuloDe(e: DomainEvent, state: MatchState, catalog: Catalog): Rotulo | null {
  const nombre = (id: string) => state.units[id]?.name ?? id;
  switch (e.type) {
    case "SpellCast": {
      const hechizo = catalog.spells[e.spellId]?.name ?? e.spellId;
      const en = Object.values(state.units).find(
        (u) => u.alive && u.pos[0] === e.target[0] && u.pos[1] === e.target[1],
      );
      const sobre = en?.id ?? e.affected[0];
      return {
        tipo: "hechizo",
        unitId: e.casterId,
        texto: sobre && sobre !== e.casterId ? `${hechizo} → ${nombre(sobre)}` : hechizo,
      };
    }
    case "StateApplied": {
      const st = estadoNombrado(catalog, e.stateId, e.modifiers);
      return {
        tipo: "estado-aplicado",
        unitId: e.targetId,
        texto: st.nombre,
        stateId: e.stateId,
        mejora: st.mejora,
      };
    }
    case "StateCleared": {
      const stateId =
        e.stateId ??
        state.units[e.targetId]?.states.find((i) => i.instanceId === e.instanceId)?.stateId;
      const st = estadoNombrado(catalog, stateId);
      return {
        tipo: "estado-perdido",
        unitId: e.targetId,
        texto: `Fin de ${st.nombre}`,
        ...(stateId !== undefined ? { stateId } : {}),
        mejora: st.mejora,
      };
    }
    case "PreparedAttackQueued":
      return {
        tipo: "carga",
        unitId: e.attackerId,
        texto: `Carga ${arma(catalog, e.actionId)}…`,
        detalle: `impacta en la UT ${e.ut}`,
      };
    case "AttackResolved":
      return e.prepared
        ? {
            tipo: "preparado-impacta",
            unitId: e.defenderId,
            texto: `¡${arma(catalog, e.actionId)} impacta!`,
          }
        : null;
    case "PreparedAttackCancelled":
      return {
        tipo: "preparado-falla",
        unitId: e.attackerId,
        texto: `${arma(catalog, e.actionId)} no golpea`,
        detalle: motivoPreparadoFallido(e.reason, nombre(e.defenderId)),
      };
    default:
      return null;
  }
}
