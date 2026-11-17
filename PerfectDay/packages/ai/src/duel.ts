/**
 * Duelo asimétrico IA contra IA (ESP-006 T4.2, DEC-038): dos ejércitos distintos se enfrentan con varias semillas y
 * se agregan las tasas de victoria. Cada semilla se juega dos veces, cambiando de bando, para anular la ventaja de
 * lado y de despliegue. Lo usa el script de calibración del point-buy (apps/sim/src/calibrate.ts).
 */
import type { Catalog, GameMap, Id, Side } from "@perfectday/content";
import type { ArmyInput } from "@perfectday/rules-core";
import { simulate, type SimOptions } from "./simulate";

/** Unidad de un ejército de duelo: id (rango 1) o id con rango. */
export type DuelUnit = Id | { readonly unitId: Id; readonly rank: number };

export interface DuelGame {
  readonly seed: number;
  /** Bando del ejército A en esta partida ("A" normal, "B" con los bandos cambiados). */
  readonly armyASide: Side;
  readonly status: "TERMINADA" | "ATASCADA";
  /** Ejército ganador ("A" o "B", no el bando) o null si no hay ganador. */
  readonly winner: "A" | "B" | null;
  readonly eventCount: number;
}

export interface DuelResult {
  readonly games: number;
  readonly winsA: number;
  readonly winsB: number;
  /** Partidas atascadas o sin ganador. */
  readonly undecided: number;
  /** winsA / games (las indecisas cuentan como no ganadas por nadie). */
  readonly winRateA: number;
  readonly winRateB: number;
  readonly avgEvents: number;
  readonly results: readonly DuelGame[];
}

const toUnit = (u: DuelUnit) => (typeof u === "string" ? { unitId: u, rank: 1 } : u);

/** Coloca un ejército en las primeras casillas de la zona de su bando (como mirrorArmies). */
export function placeArmy(map: GameMap, side: Side, army: readonly DuelUnit[]): ArmyInput {
  const zone = [...map.deployZones[side]].sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  if (zone.length < army.length)
    throw new Error(`zona ${side} con ${zone.length} casillas para ${army.length} unidades`);
  return {
    side,
    units: army.map((u, k) => ({
      ...toUnit(u),
      pos: zone[side === "A" ? k : zone.length - 1 - k] as readonly [number, number],
    })),
  };
}

export function duel(
  catalog: Catalog,
  map: GameMap,
  armyA: readonly DuelUnit[],
  armyB: readonly DuelUnit[],
  seeds: readonly number[],
  options: SimOptions = {},
): DuelResult {
  const results: DuelGame[] = [];
  for (const seed of seeds) {
    for (const armyASide of ["A", "B"] as const) {
      const other: Side = armyASide === "A" ? "B" : "A";
      const armies = [placeArmy(map, armyASide, armyA), placeArmy(map, other, armyB)].sort((p, q) =>
        p.side.localeCompare(q.side),
      );
      const r = simulate(catalog, map, armies, seed, options);
      const winner =
        r.status === "TERMINADA" && r.winner ? (r.winner === armyASide ? "A" : "B") : null;
      results.push({ seed, armyASide, status: r.status, winner, eventCount: r.eventCount });
    }
  }
  const games = results.length;
  const winsA = results.filter((r) => r.winner === "A").length;
  const winsB = results.filter((r) => r.winner === "B").length;
  return {
    games,
    winsA,
    winsB,
    undecided: games - winsA - winsB,
    winRateA: games ? winsA / games : 0,
    winRateB: games ? winsB / games : 0,
    avgEvents: games ? results.reduce((a, r) => a + r.eventCount, 0) / games : 0,
    results,
  };
}
