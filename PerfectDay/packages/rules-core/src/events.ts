/**
 * Eventos de dominio (DEC-009): hechos ya decididos, autosuficientes (apply() no necesita el catálogo).
 * Todo evento que consume aleatoriedad lleva sus tiradas en `rolls` (DEC-008).
 */
import type { Attrs, Effect, GameMap, Id, Modifier, Side } from "@perfectday/content";
import type { CritCause } from "./critico";
import type { Cell } from "./grid";

export interface DeployedUnit {
  readonly id: string;
  readonly side: Side;
  readonly unitId: Id;
  readonly name: string;
  readonly rank: number;
  readonly attrs: Attrs;
  readonly maxPv: number;
  readonly pm: number;
  readonly pos: Cell;
}

export interface StrikeEventData {
  readonly attackerId: string;
  readonly defenderId: string;
  readonly actionId: Id;
  readonly from: Cell;
  readonly to: Cell;
  /** Atributos efectivos usados (base + estados + apoyos). */
  readonly attacker: Attrs;
  readonly defender: Attrs;
  readonly distance: number;
  /**
   * Tiradas consumidas: [r1 impacto, r2 crítico/roce] con las reglas originales; D-1 y D-2 (DEC-096) retiran la
   * suya, y con las dos el golpe no lleva tiradas.
   */
  readonly rolls: readonly number[];
  readonly hitMod: number;
  readonly baseDamage: number;
  readonly multiplier: number;
  readonly crit: boolean;
  readonly weak: boolean;
  /** Causas del crítico condicional (DEC-096); ausente con crítico por tirada o si el golpe no es crítico. */
  readonly critBy?: readonly CritCause[];
  /** Daño aplicado en PV enteros (DEC-018). */
  readonly damage: number;
  /** PV restantes del defensor tras el golpe. */
  readonly defenderPv: number;
  readonly prepared: boolean;
  readonly multi: boolean;
}

export type CancelReason = "OBJETIVO_MUERTO" | "FUERA_DE_ALCANCE";

export type DomainEvent =
  | {
      readonly type: "MatchCreated";
      readonly seed: number;
      readonly catalogVersion: string;
      readonly map: GameMap;
    }
  | {
      readonly type: "UnitDeployed";
      readonly unit: DeployedUnit;
      /** Puntos de rango añadidos por atributo. */
      readonly added: Readonly<Partial<Record<keyof Attrs, number>>>;
      /** Tiradas del reparto de puntos de rango (vacío si los atributos venían prefijados). */
      readonly rolls: readonly number[];
      readonly firstActivationUt: number;
    }
  | { readonly type: "MatchStarted" }
  | {
      readonly type: "ActivationStarted";
      readonly accidentId: string;
      readonly unitId: string;
      readonly ut: number;
    }
  | {
      readonly type: "UnitMoved";
      readonly unitId: string;
      readonly from: Cell;
      readonly to: Cell;
      readonly path: readonly Cell[];
      /** Coste en UT calculado por el núcleo (0 en un paso de carga). */
      readonly utCost: number;
      readonly charge: boolean;
    }
  | {
      readonly type: "ChargeAttempted";
      readonly unitId: string;
      readonly attempt: number;
      readonly probability: number;
      readonly rolls: readonly [number];
      readonly success: boolean;
    }
  | ({ readonly type: "AttackResolved" } & StrikeEventData)
  | ({ readonly type: "CounterAttackResolved" } & StrikeEventData)
  | {
      readonly type: "PreparedAttackQueued";
      readonly accidentId: string;
      readonly attackerId: string;
      readonly defenderId: string;
      readonly actionId: Id;
      readonly ut: number;
    }
  | { readonly type: "PreparedAttackTriggered"; readonly accidentId: string; readonly ut: number }
  | {
      readonly type: "PreparedAttackCancelled";
      readonly accidentId: string;
      readonly attackerId: string;
      readonly defenderId: string;
      readonly reason: CancelReason;
      /** P-11: arma del ataque anulado, para nombrarla. Opcional: los registros anteriores no lo llevan. */
      readonly actionId?: Id;
    }
  | {
      readonly type: "StateApplied";
      readonly targetId: string;
      readonly stateId: Id;
      readonly instanceId: string;
      readonly ut: number;
      readonly endsAt: number;
      readonly modifiers: readonly Modifier[];
      readonly firstTickUt: number | null;
      /** Instancia previa del mismo estado en la misma víctima que se sustituye (no se acumula). */
      readonly replacedInstanceId: string | null;
    }
  | {
      readonly type: "StateTicked";
      readonly accidentId: string;
      readonly instanceId: string;
      readonly targetId: string;
      /** A-08: estado que actúa, para nombrarlo. Opcional: los registros anteriores no lo llevan. */
      readonly stateId?: Id;
      readonly ut: number;
      readonly effect: Effect["kind"];
      /** Variación del daño acumulado (positiva = daño, negativa = curación). */
      readonly damageDelta: number;
      readonly nextTickUt: number | null;
    }
  | {
      readonly type: "StateCleared";
      readonly accidentId: string;
      readonly instanceId: string;
      readonly targetId: string;
      /** A-08: estado que termina, para nombrarlo. Opcional: los registros anteriores no lo llevan. */
      readonly stateId?: Id;
      readonly ut: number;
    }
  | {
      readonly type: "SpellCast";
      readonly casterId: string;
      readonly spellId: Id;
      readonly target: Cell;
      readonly pmCost: number;
      readonly failChance: number;
      readonly rolls: readonly [number];
      readonly affected: readonly string[];
    }
  | {
      readonly type: "SpellFailed";
      readonly casterId: string;
      readonly spellId: Id;
      readonly target: Cell;
      readonly pmCost: number;
      readonly failChance: number;
      readonly rolls: readonly [number];
    }
  | {
      readonly type: "SpellEffectResolved";
      readonly casterId: string;
      readonly targetId: string;
      readonly spellId: Id;
      readonly effect: Effect["kind"];
      readonly failure: boolean;
      readonly rolls: readonly number[];
      readonly hitMod: number | null;
      readonly crit: boolean;
      readonly weak: boolean;
      /** Causas del crítico condicional (DEC-096); ausente con crítico por tirada o si no es crítico. */
      readonly critBy?: readonly CritCause[];
      readonly damageDelta: number;
    }
  | {
      readonly type: "UnitDied";
      readonly unitId: string;
      readonly cause: string;
      /** Sucesos de la unidad retirados de la pila. */
      readonly purged: readonly string[];
    }
  | {
      readonly type: "ActivationEnded";
      readonly unitId: string;
      readonly accidentId: string;
      readonly turnTime: number;
      readonly nextUt: number;
    }
  | { readonly type: "MatchEnded"; readonly winner: Side | null; readonly reason: "aniquilacion" };

export type DomainEventType = DomainEvent["type"];
