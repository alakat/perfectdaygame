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
 * Causas por las que el golpe de `att` sobre `def` es crítico con el estado actual (vacío = golpe normal). Es la
 * ÚNICA regla de crítico condicional: la usan el motor al resolver y, a través de él, la previsión.
 */
export function critCauses(
  state: MatchState,
  catalog: Catalog,
  att: UnitState,
  def: UnitState,
  prepared: boolean,
): CritCause[] {
  const con = catalog.rules.reglas?.critico.con;
  if (!con) return [];
  const out: CritCause[] = [];
  if (con.preparado && prepared) out.push("preparado");
  if (con.estado && def.states.some((s) => isHarmfulState(catalog, s))) out.push("estado");
  if (
    con.apoyo &&
    aurasAt(state, catalog, att.pos, att.side, "attack", att.id).some((a) =>
      a.modifiers.some(actua),
    )
  ) {
    out.push("apoyo");
  }
  return out;
}
