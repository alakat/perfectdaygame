/**
 * Crítico condicional (DEC-096, D-2; ESP-013 §3): un golpe es crítico por algo que el jugador ve en el tablero, sin
 * tirada. Tres condiciones, cada una conmutable en el conjunto de reglas: el golpe es el impacto de un ataque
 * preparado, el objetivo tiene un estado alterado perjudicial, o el atacante recibe un apoyo ofensivo con efecto.
 * No se acumulan: una o tres dan el mismo multiplicador.
 */
import type { Catalog, Effect, Modifier, RulesConfig } from "@perfectday/content";
import { aurasAt } from "./attrs";
import type { MatchState, StateInstance, UnitState } from "./state";

export type CritCause = "preparado" | "estado" | "apoyo";

/** ¿Resuelve este catálogo el impacto sin tirada (D-1)? */
export const impactoSinTirada = (rules: RulesConfig): boolean => rules.reglas?.piezas.d1 ?? false;

/** ¿Resuelve este catálogo el crítico por condiciones, sin tirada ni roce (D-2)? */
export const criticoCondicional = (rules: RulesConfig): boolean => rules.reglas?.piezas.d2 ?? false;

const quita = (m: Modifier): boolean => (m.add ?? 0) < 0 || (m.mult ?? 1) < 1;
const actua = (m: Modifier): boolean => (m.add ?? 0) !== 0 || (m.mult ?? 1) !== 1;
const dana = (e: Effect | undefined): boolean =>
  e !== undefined &&
  (e.kind === "damage" ||
    e.kind === "flatDamage" ||
    e.kind === "percentVitDamage" ||
    e.kind === "death");

/**
 * ¿Es perjudicial esta instancia de estado? Lo es si resta algún atributo (suma negativa o multiplicador menor que
 * 1) o si hace daño periódico. Un estado solo beneficioso (una coraza) no abre el crítico.
 */
export function isHarmfulState(catalog: Catalog, s: StateInstance): boolean {
  return s.modifiers.some(quita) || dana(catalog.states[s.stateId]?.tick?.effect);
}

/**
 * Una causa del crítico con lo que la hace verdad en el tablero: qué estados perjudiciales lleva el objetivo o qué
 * aliadas apoyan el golpe. La interfaz lo pone en palabras («el objetivo está Envenenado», «te apoya Elvira») sin
 * volver a mirar las reglas (DEC-079, DEC-095).
 */
export interface CritReason {
  readonly causa: CritCause;
  /** Estados perjudiciales del objetivo (solo en la causa «estado»). */
  readonly estados: readonly { readonly stateId: string; readonly nombre: string }[];
  /** Aliadas que dan el apoyo ofensivo (solo en la causa «apoyo»). */
  readonly apoyos: readonly { readonly unitId: string; readonly nombre: string }[];
}

/**
 * Causas por las que el golpe de `att` sobre `def` es crítico con el estado actual (vacío = golpe normal), con su
 * detalle. Es la ÚNICA regla de crítico condicional (DEC-096): la usan el motor al resolver (`critCauses`) y la
 * previsión para explicarlo.
 */
export function critReasons(
  state: MatchState,
  catalog: Catalog,
  att: UnitState,
  def: UnitState,
  prepared: boolean,
): CritReason[] {
  const con = catalog.rules.reglas?.critico.con;
  if (!con) return [];
  const out: CritReason[] = [];
  if (con.preparado && prepared) out.push({ causa: "preparado", estados: [], apoyos: [] });
  if (con.estado) {
    const vistos = new Set<string>();
    const estados = def.states
      .filter((s) => isHarmfulState(catalog, s))
      .filter((s) => !vistos.has(s.stateId) && vistos.add(s.stateId))
      .map((s) => ({ stateId: s.stateId, nombre: catalog.states[s.stateId]?.name ?? s.stateId }));
    if (estados.length > 0) out.push({ causa: "estado", estados, apoyos: [] });
  }
  if (con.apoyo) {
    const apoyos = aurasAt(state, catalog, att.pos, att.side, "attack", att.id)
      .filter((a) => a.modifiers.some(actua))
      .map((a) => ({
        unitId: a.providerId,
        nombre: state.units[a.providerId]?.name ?? a.providerId,
      }));
    if (apoyos.length > 0) out.push({ causa: "apoyo", estados: [], apoyos });
  }
  return out;
}

/** Causas por las que el golpe de `att` sobre `def` es crítico (vacío = golpe normal). Ver `critReasons`. */
export function critCauses(
  state: MatchState,
  catalog: Catalog,
  att: UnitState,
  def: UnitState,
  prepared: boolean,
): CritCause[] {
  return critReasons(state, catalog, att, def, prepared).map((r) => r.causa);
}
