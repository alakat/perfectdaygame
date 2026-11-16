/** Andamiaje de tests: construir escenarios concretos sobre estados de datos planos. */
import type { Attrs, GameMap } from "@perfectday/content";
import { expect } from "vitest";
import type { ArmyInput, DomainEvent, Intent, MatchState, RngState, UnitState } from "../src";
import { advance, applyAll, compareAccidents, decide, initMatch, scriptedRng, step } from "../src";
import { CATALOG, makeMap } from "./fixtures/catalog";

export interface UnitSpec {
  readonly unitId: string;
  readonly pos: readonly [number, number];
  readonly attrs?: Partial<Attrs>;
  readonly rank?: number;
}

/** Crea una partida con atributos prefijados (base del catálogo + parches) para controlar el caso. */
export function setup(
  a: readonly UnitSpec[],
  b: readonly UnitSpec[],
  opts: { map?: GameMap; seed?: number } = {},
): { state: MatchState; events: readonly DomainEvent[] } {
  const toArmy = (side: "A" | "B", specs: readonly UnitSpec[]): ArmyInput => ({
    side,
    units: specs.map((s) => {
      const def = CATALOG.units[s.unitId];
      if (!def) throw new Error(s.unitId);
      return {
        unitId: s.unitId,
        rank: s.rank ?? 1,
        pos: s.pos,
        attrs: { ...def.baseAttrs, ...s.attrs },
      };
    }),
  });
  return initMatch(
    CATALOG,
    opts.map ?? makeMap(10, 10),
    [toArmy("A", a), toArmy("B", b)],
    opts.seed ?? 1,
  );
}

/** Fija tiradas exactas para los próximos eventos. */
export function withRolls(state: MatchState, rolls: readonly number[]): MatchState {
  const rng: RngState = scriptedRng(rolls);
  return { ...state, rng };
}

export function patchUnit(
  state: MatchState,
  id: string,
  patch: Partial<Omit<UnitState, "id">>,
): MatchState {
  const u = state.units[id];
  if (!u) throw new Error(id);
  return { ...state, units: { ...state.units, [id]: { ...u, ...patch } } };
}

/**
 * Da la activación a una unidad en el UT indicado: retira su activación pendiente y desplaza el
 * resto de sucesos anteriores a ese UT para que sigan en el futuro (solo para tests).
 */
export function startTurn(state: MatchState, unitId: string, ut: number): MatchState {
  const stack = state.stack
    .filter((a) => !(a.kind === "activation" && a.unitId === unitId))
    .map((a) => (a.ut < ut ? { ...a, ut: a.ut + ut } : a))
    .sort(compareAccidents);
  return {
    ...state,
    stack,
    time: ut,
    active: {
      unitId,
      startedAt: ut,
      turnTime: 0,
      moved: false,
      chargeTries: 0,
      chargeSteps: 0,
    },
  };
}

/** decide + apply (sin avanzar); falla el test si la intención se rechaza. */
export function act(
  state: MatchState,
  intent: Intent,
): { state: MatchState; events: readonly DomainEvent[] } {
  const r = decide(state, intent, CATALOG);
  if (!r.ok) throw new Error(`rechazada: ${r.reason} ${r.message}`);
  return { state: applyAll(state, r.events), events: r.events };
}

export function stepOk(state: MatchState, intent: Intent) {
  const r = step(state, intent, CATALOG);
  expect(r.ok, r.ok ? "" : `${r.reason}`).toBe(true);
  return r;
}

export function adv(state: MatchState): { state: MatchState; events: readonly DomainEvent[] } {
  const events = advance(state, CATALOG);
  return { state: applyAll(state, events), events };
}

export const types = (events: readonly DomainEvent[]): string[] => events.map((e) => e.type);

export function only<T extends DomainEvent["type"]>(
  events: readonly DomainEvent[],
  type: T,
): Extract<DomainEvent, { type: T }>[] {
  return events.filter((e): e is Extract<DomainEvent, { type: T }> => e.type === type);
}

export function first<T extends DomainEvent["type"]>(
  events: readonly DomainEvent[],
  type: T,
): Extract<DomainEvent, { type: T }> {
  const e = only(events, type)[0];
  if (!e) throw new Error(`sin evento ${type} en ${types(events).join(",")}`);
  return e;
}
