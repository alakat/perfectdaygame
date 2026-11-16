/** Intenciones del jugador y errores de regla (DEC-009, ESP-002 §2). */
import type { Id } from "@perfectday/content";
import type { Cell } from "./grid";
import type { DomainEvent } from "./events";

export type Intent =
  | { readonly type: "Move"; readonly unitId: string; readonly to: Cell }
  | {
      readonly type: "Attack";
      readonly unitId: string;
      readonly actionId: Id;
      readonly target: Cell;
    }
  | { readonly type: "Cast"; readonly unitId: string; readonly spellId: Id; readonly target: Cell }
  | { readonly type: "Wait"; readonly unitId: string }
  | { readonly type: "EndActivation"; readonly unitId: string }
  | { readonly type: "Charge"; readonly unitId: string };

export type RuleErrorCode =
  | "INTENCION_INVALIDA"
  | "PARTIDA_TERMINADA"
  | "SIN_ACTIVACION"
  | "NO_ES_SU_ACTIVACION"
  | "UNIDAD_INEXISTENTE"
  | "FUERA_DEL_CAMPO"
  | "CASILLA_OCUPADA"
  | "NO_ALCANZABLE"
  | "ACCION_INVALIDA"
  | "OBJETIVO_INVALIDO"
  | "FUERA_DE_ALCANCE"
  | "PM_INSUFICIENTES"
  | "MAX_INTENTOS";

export type DecideResult =
  | { readonly ok: true; readonly events: readonly DomainEvent[] }
  | { readonly ok: false; readonly reason: RuleErrorCode; readonly message: string };

export const reject = (reason: RuleErrorCode, message: string): DecideResult => ({
  ok: false,
  reason,
  message,
});
