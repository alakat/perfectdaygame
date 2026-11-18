/**
 * Golpes que se sienten (DEC-042): qué enseña el tablero por cada evento de dominio (número flotante,
 * destello, sacudida). Función pura; el tablero Phaser solo la dibuja y el sonido usa su propio mapeo.
 */
import type { DomainEvent } from "@perfectday/rules-core";

export type FeedbackKind = "dano" | "fallo" | "critico" | "curacion";

export interface Feedback {
  /** Unidad sobre la que flota el texto. */
  readonly unitId: string;
  readonly kind: FeedbackKind;
  readonly text: string;
  /** Destello breve de la unidad (solo si pierde PV). */
  readonly flash: boolean;
  /** Sacudida ligera del tablero (crítico). */
  readonly shake: boolean;
}

const n = (v: number) => String(Math.round(Math.abs(v)));

/** Respuesta visual de un evento, o null si el evento no golpea ni cura a nadie. */
export function feedbackFor(e: DomainEvent): Feedback | null {
  switch (e.type) {
    case "AttackResolved":
    case "CounterAttackResolved":
      if (e.damage <= 0)
        return { unitId: e.defenderId, kind: "fallo", text: "Fallo", flash: false, shake: false };
      return e.crit
        ? {
            unitId: e.defenderId,
            kind: "critico",
            text: `¡${n(e.damage)}!`,
            flash: true,
            shake: true,
          }
        : {
            unitId: e.defenderId,
            kind: "dano",
            text: `-${n(e.damage)}${e.weak ? " roce" : ""}`,
            flash: true,
            shake: false,
          };
    case "SpellFailed":
      return { unitId: e.casterId, kind: "fallo", text: "Fallo", flash: false, shake: false };
    case "SpellEffectResolved":
    case "StateTicked": {
      if (e.damageDelta === 0) return null;
      if (e.damageDelta < 0)
        return {
          unitId: e.targetId,
          kind: "curacion",
          text: `+${n(e.damageDelta)}`,
          flash: false,
          shake: false,
        };
      const crit = e.type === "SpellEffectResolved" && e.crit;
      return {
        unitId: e.targetId,
        kind: crit ? "critico" : "dano",
        text: crit ? `¡${n(e.damageDelta)}!` : `-${n(e.damageDelta)}`,
        flash: true,
        shake: crit,
      };
    }
    default:
      return null;
  }
}

/** ¿El evento sacude el tablero? Críticos y muertes. */
export function shakes(e: DomainEvent): boolean {
  return e.type === "UnitDied" || (feedbackFor(e)?.shake ?? false);
}

export const FEEDBACK_STYLE: Record<FeedbackKind, { color: string; scale: number }> = {
  dano: { color: "#ffffff", scale: 1 },
  fallo: { color: "#b8c0cc", scale: 0.85 },
  critico: { color: "#ffd84d", scale: 1.45 },
  curacion: { color: "#7dff8a", scale: 1 },
};
