/** Mapeo evento de dominio → sonido (DEC-042). Función pura: quién escucha decide «tu turno» y el final. */
import type { Side } from "@perfectday/content";
import type { DomainEvent } from "@perfectday/rules-core";
import type { SoundId } from "./recipes";

export interface Listener {
  /** Bandos que controla quien escucha. */
  readonly controlledSides: readonly Side[];
  /** Bando de una unidad de la partida (para saber si la activación es propia). */
  readonly sideOf: (unitId: string) => Side | undefined;
}

export function soundFor(e: DomainEvent, who: Listener): SoundId | null {
  switch (e.type) {
    case "ActivationStarted": {
      const side = who.sideOf(e.unitId);
      return side && who.controlledSides.includes(side) ? "turno" : null;
    }
    case "UnitMoved":
      return "paso";
    case "AttackResolved":
    case "CounterAttackResolved":
      return e.damage <= 0 ? "fallo" : e.crit ? "critico" : "golpe";
    case "SpellCast":
      return "hechizo";
    case "SpellFailed":
      return "fallo";
    case "SpellEffectResolved":
    case "StateTicked":
      if (e.damageDelta === 0) return null;
      if (e.damageDelta < 0) return "curacion";
      return e.type === "SpellEffectResolved" && e.crit ? "critico" : "golpe";
    case "UnitDied":
      return "muerte";
    case "MatchEnded":
      return e.winner !== null && who.controlledSides.includes(e.winner) ? "victoria" : "derrota";
    default:
      return null;
  }
}
