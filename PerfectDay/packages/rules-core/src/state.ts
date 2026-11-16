/**
 * Estado de partida inmutable y serializable (JSON) del núcleo de reglas (DEC-009).
 * Pila de activación ordenada por (UT, prioridad, secuencia de inserción): desempate total (DEC-006).
 */
import type { Attrs, GameMap, Id, Modifier, Side } from "@perfectday/content";
import type { Cell } from "./grid";
import type { RngState } from "./rng";

/** Instancia propia de un estado alterado por víctima y aplicación (DEC-007, BUG-003). */
export interface StateInstance {
  readonly instanceId: string;
  readonly stateId: Id;
  readonly appliedAt: number;
  readonly endsAt: number;
  readonly modifiers: readonly Modifier[];
}

export interface UnitState {
  /** Id de instancia en la partida: "A1", "B2"… */
  readonly id: string;
  readonly side: Side;
  /** Id de la unidad en el catálogo. */
  readonly unitId: Id;
  readonly name: string;
  readonly rank: number;
  /** Atributos base + puntos de rango; nunca los mutan apoyos ni estados (DEC-007, BUG-006). */
  readonly attrs: Attrs;
  /** PV máximos = VIT × escala (DEC-018). */
  readonly maxPv: number;
  /** Daño acumulado en PV enteros. */
  readonly damage: number;
  /** PM restantes (AM × 100 al empezar). */
  readonly pm: number;
  readonly pos: Cell;
  readonly alive: boolean;
  readonly states: readonly StateInstance[];
}

interface AccidentBase {
  /** Identificador estable del suceso ("acc-N"). */
  readonly id: string;
  readonly ut: number;
  /** 0 normal; 1 fin de estado (se procesa tras los ticks del mismo UT). */
  readonly prio: number;
  readonly seq: number;
  /** Unidad propietaria: la que se activa, la atacante o la portadora del estado. */
  readonly unitId: string;
}

/** Suceso de la pila de activación. */
export type Accident =
  | (AccidentBase & { readonly kind: "activation" })
  | (AccidentBase & {
      readonly kind: "preparedAttack";
      readonly targetId: string;
      readonly actionId: Id;
    })
  | (AccidentBase & { readonly kind: "stateTick"; readonly instanceId: string })
  | (AccidentBase & { readonly kind: "stateClear"; readonly instanceId: string });

export interface ActiveTurn {
  readonly unitId: string;
  readonly startedAt: number;
  /** UT acumuladas en la activación en curso (tiempo de activación). */
  readonly turnTime: number;
  readonly moved: boolean;
  readonly chargeTries: number;
  /** Pasos gratuitos concedidos por «¡A por ellos!» pendientes de usar. */
  readonly chargeSteps: number;
}

export interface MatchState {
  readonly catalogVersion: string;
  readonly seed: number;
  readonly map: GameMap;
  readonly rng: RngState;
  /** Reloj de partida: UT del último suceso procesado. */
  readonly time: number;
  readonly nextSeq: number;
  readonly nextInstance: number;
  readonly units: Readonly<Record<string, UnitState>>;
  /** Orden de despliegue (iteración determinista). */
  readonly unitOrder: readonly string[];
  /** Pila de activación, siempre ordenada por (ut, prio, seq). */
  readonly stack: readonly Accident[];
  readonly active: ActiveTurn | null;
  readonly status: "setup" | "playing" | "ended";
  readonly winner: Side | null;
  readonly endReason: string | null;
}

export function compareAccidents(a: Accident, b: Accident): number {
  return a.ut - b.ut || a.prio - b.prio || a.seq - b.seq;
}

/** Distribuye Omit sobre la unión. */
export type NewAccident = Accident extends infer A
  ? A extends Accident
    ? Omit<A, "id" | "seq">
    : never
  : never;

export function accidentIdFor(seq: number): string {
  return `acc-${seq}`;
}

/** Inserta un suceso en la pila respetando el orden total; el id deriva de la secuencia. */
export function pushAccident(state: MatchState, acc: NewAccident): MatchState {
  const seq = state.nextSeq;
  const full = { ...acc, id: accidentIdFor(seq), seq } as Accident;
  const stack = [...state.stack, full].sort(compareAccidents);
  return { ...state, stack, nextSeq: seq + 1 };
}

export function removeAccidents(state: MatchState, pred: (a: Accident) => boolean): MatchState {
  return { ...state, stack: state.stack.filter((a) => !pred(a)) };
}

export function getUnit(state: MatchState, id: string): UnitState | undefined {
  return state.units[id];
}

export function mustUnit(state: MatchState, id: string): UnitState {
  const u = state.units[id];
  if (!u) throw new Error(`unidad inexistente: ${id}`);
  return u;
}

export function updateUnit(
  state: MatchState,
  id: string,
  fn: (u: UnitState) => UnitState,
): MatchState {
  return { ...state, units: { ...state.units, [id]: fn(mustUnit(state, id)) } };
}

export function unitAt(state: MatchState, c: Cell): UnitState | undefined {
  for (const id of state.unitOrder) {
    const u = state.units[id];
    if (u?.alive && u.pos[0] === c[0] && u.pos[1] === c[1]) return u;
  }
  return undefined;
}

export function aliveUnits(state: MatchState): UnitState[] {
  const out: UnitState[] = [];
  for (const id of state.unitOrder) {
    const u = state.units[id];
    if (u?.alive) out.push(u);
  }
  return out;
}
