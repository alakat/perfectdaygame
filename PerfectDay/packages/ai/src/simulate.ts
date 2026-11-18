/** Simulación headless IA contra IA (H1, HU-030): determinista y con corte de partidas atascadas. */
import { stableHash, type Catalog, type GameMap } from "@perfectday/content";
import { advance, applyAll, initMatch, step } from "@perfectday/rules-core";
import type { ArmyInput, DomainEvent, MatchState } from "@perfectday/rules-core";
import { chooseIntent, DEFAULT_EVALUATORS, type Evaluator } from "./index";

export interface SimOptions {
  /** Límite de eventos antes de declarar la partida ATASCADA. */
  readonly maxEvents?: number;
  readonly evaluators?: readonly Evaluator[];
  /** Evaluadores propios de un bando (DEC-045: perfiles de IA); el que falte usa `evaluators`. */
  readonly evaluatorsBySide?: Partial<Record<"A" | "B", readonly Evaluator[]>>;
}

export interface SimResult {
  readonly seed: number;
  readonly status: "TERMINADA" | "ATASCADA";
  readonly winner: MatchState["winner"];
  readonly reason: string;
  readonly events: readonly DomainEvent[];
  readonly eventCount: number;
  readonly finalTime: number;
  /** Hash del registro de eventos completo (incluidos los de initMatch). */
  readonly logHash: string;
  readonly state: MatchState;
}

export function simulate(
  catalog: Catalog,
  map: GameMap,
  armies: readonly ArmyInput[],
  seed: number,
  options: SimOptions = {},
): SimResult {
  const maxEvents = options.maxEvents ?? 10_000;
  const evaluators = options.evaluators ?? DEFAULT_EVALUATORS;
  const init = initMatch(catalog, map, armies, seed);
  const events: DomainEvent[] = [...init.events];
  let state = init.state;
  const first = advance(state, catalog);
  events.push(...first);
  state = applyAll(state, first);
  let reason = "";
  while (state.status === "playing") {
    if (events.length > maxEvents) {
      reason = `límite de ${maxEvents} eventos superado`;
      break;
    }
    let intent;
    try {
      const side = state.active ? state.units[state.active.unitId]?.side : undefined;
      intent = chooseIntent(
        state,
        catalog,
        (side && options.evaluatorsBySide?.[side]) ?? evaluators,
      );
    } catch (e) {
      reason = e instanceof Error ? e.message : String(e);
      break;
    }
    const r = step(state, intent, catalog);
    if (!r.ok) {
      reason = `intención rechazada: ${r.reason}`;
      break;
    }
    events.push(...r.events);
    state = r.state;
  }
  const ended = state.status === "ended";
  return {
    seed,
    status: ended ? "TERMINADA" : "ATASCADA",
    winner: state.winner,
    reason: ended ? (state.endReason ?? "fin") : reason,
    events,
    eventCount: events.length,
    finalTime: state.time,
    logHash: stableHash(events),
    state,
  };
}

/** Ejércitos espejo para el simulador: misma composición en cada bando, en las primeras casillas de su zona. */
export function mirrorArmies(map: GameMap, unitIds: readonly string[], rank = 1): ArmyInput[] {
  return (["A", "B"] as const).map((side) => {
    const zone = [...map.deployZones[side]].sort((p, q) => p[1] - q[1] || p[0] - q[0]);
    if (zone.length < unitIds.length)
      throw new Error(`zona ${side} con ${zone.length} casillas para ${unitIds.length} unidades`);
    return {
      side,
      units: unitIds.map((unitId, k) => ({
        unitId,
        rank,
        pos: zone[side === "A" ? k : zone.length - 1 - k] as readonly [number, number],
      })),
    };
  });
}
