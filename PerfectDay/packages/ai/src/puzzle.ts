/**
 * Puzles tácticos «gana en N activaciones» (DEC-050): estado inicial con posiciones y PV fijos, veredicto
 * de una posición y solucionador por búsqueda exhaustiva sobre el motor. Todo es puro y determinista
 * (DEC-008, DEC-009): mismo puzle -> mismo resultado. El rival responde con la IA por defecto (DEC-028).
 */
import type { Catalog, GameMap, Id, Puzzle } from "@perfectday/content";
import {
  advance,
  applyAll,
  attackTargets,
  initMatch,
  reachableCells,
  step,
} from "@perfectday/rules-core";
import type { DomainEvent, Intent, MatchState, UnitState } from "@perfectday/rules-core";
import { chooseIntent } from "./index";

export class PuzzleError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "PuzzleError";
  }
}

/** Fija los PV iniciales del puzle sobre el estado recién creado (antes de la primera activación). */
export function applyPuzzlePv(state: MatchState, puzzle: Puzzle): MatchState {
  const units: Record<string, UnitState> = { ...state.units };
  const fix = (side: "A" | "B", list: Puzzle["player"]) => {
    list.forEach((p, i) => {
      const id = `${side}${i + 1}`;
      const u = units[id];
      if (!u || p.pv === undefined) return;
      if (p.pv > u.maxPv) {
        throw new PuzzleError("PV_EXCESIVOS", `${id}: PV ${p.pv} > máximo ${u.maxPv}`);
      }
      units[id] = { ...u, damage: u.maxPv - p.pv };
    });
  };
  fix("A", puzzle.player);
  fix("B", puzzle.enemy);
  return { ...state, units };
}

/** Ejércitos del puzle tal como los pide initMatch (posiciones fijas, sin despliegue). */
export function puzzleArmies(puzzle: Puzzle) {
  const army = (list: Puzzle["player"]) =>
    list.map((u) => ({ unitId: u.unitId as Id, rank: u.rank, pos: [u.pos[0], u.pos[1]] as const }));
  return [
    { side: "A" as const, units: army(puzzle.player) },
    { side: "B" as const, units: army(puzzle.enemy) },
  ];
}

/** Estado inicial del puzle, ya en la primera activación. Lanza PuzzleError si los datos no encajan. */
export function puzzleInitialState(catalog: Catalog, map: GameMap, puzzle: Puzzle): MatchState {
  if (map.id !== puzzle.mapId) {
    throw new PuzzleError("MAPA_DISTINTO", `el puzle pide ${puzzle.mapId} y se dio ${map.id}`);
  }
  let state: MatchState;
  try {
    state = initMatch(catalog, map, puzzleArmies(puzzle), puzzle.seed).state;
  } catch (e) {
    throw new PuzzleError("DESPLIEGUE_INVALIDO", e instanceof Error ? e.message : String(e));
  }
  state = applyPuzzlePv(state, puzzle);
  return applyAll(state, advance(state, catalog));
}

export type PuzzleStatus = "en-curso" | "resuelto" | "fallado";

/** Activaciones propias (bando A) empezadas en una lista de eventos. */
export function playerActivations(
  events: readonly DomainEvent[],
  state: Pick<MatchState, "units">,
): number {
  let n = 0;
  for (const e of events) {
    if (e.type === "ActivationStarted" && state.units[e.unitId]?.side === "A") n += 1;
  }
  return n;
}

export function objectiveMet(puzzle: Puzzle, state: MatchState): boolean {
  const o = puzzle.objective;
  if (o.kind === "eliminar") return o.targets.every((t) => state.units[t]?.alive === false);
  return state.unitOrder.every((id) => {
    const u = state.units[id];
    return !u || u.side !== "B" || !u.alive;
  });
}

/**
 * Veredicto de una posición: resuelto si se cumple el objetivo; fallado si la partida terminó sin
 * cumplirlo o si empezó una activación propia más allá del límite (lo ya lanzado, como un golpe
 * preparado o un veneno, aún cuenta mientras no vuelva a tocarle al jugador).
 */
export function puzzleStatus(puzzle: Puzzle, state: MatchState, used: number): PuzzleStatus {
  if (objectiveMet(puzzle, state)) return "resuelto";
  if (state.status === "ended" || used > puzzle.limit) return "fallado";
  return "en-curso";
}

function activeUnit(state: MatchState): UnitState | undefined {
  return state.active ? state.units[state.active.unitId] : undefined;
}

/** Intenciones que el jugador puede probar con la unidad activa (decide() descarta las inválidas). */
function playerIntents(state: MatchState, catalog: Catalog, self: UnitState): Intent[] {
  const out: Intent[] = [];
  const seen = new Set<string>();
  for (const actionId of catalog.units[self.unitId]?.actions ?? []) {
    if (seen.has(actionId)) continue;
    seen.add(actionId);
    if (catalog.weapons[actionId]) {
      for (const target of attackTargets(state, catalog, self.id, actionId)) {
        out.push({ type: "Attack", unitId: self.id, actionId, target });
      }
    } else if (catalog.spells[actionId]) {
      for (const id of state.unitOrder) {
        const u = state.units[id];
        if (u?.alive) out.push({ type: "Cast", unitId: self.id, spellId: actionId, target: u.pos });
      }
    }
  }
  for (const to of reachableCells(state, catalog, self.id)) {
    out.push({ type: "Move", unitId: self.id, to });
  }
  out.push({ type: "Charge", unitId: self.id }, { type: "EndActivation", unitId: self.id });
  out.push({ type: "Wait", unitId: self.id });
  return out;
}

interface Settled {
  readonly state: MatchState;
  readonly used: number;
}

/** Hace jugar al rival (IA por defecto) hasta que le toque al jugador o el puzle quede decidido. */
function settle(catalog: Catalog, puzzle: Puzzle, start: MatchState, usedStart: number): Settled {
  let state = start;
  let used = usedStart;
  for (let guard = 0; guard < 500; guard++) {
    if (puzzleStatus(puzzle, state, used) !== "en-curso") break;
    const active = activeUnit(state);
    if (!active || active.side === "A") break;
    let intent: Intent;
    try {
      intent = chooseIntent(state, catalog);
    } catch {
      intent = { type: "EndActivation", unitId: active.id };
    }
    let r = step(state, intent, catalog);
    if (!r.ok) r = step(state, { type: "EndActivation", unitId: active.id }, catalog);
    if (!r.ok) break;
    used += playerActivations(r.events, r.state);
    state = r.state;
  }
  return { state, used };
}

export interface PuzzleSolution {
  readonly solvable: boolean;
  /** Secuencias distintas de intenciones del jugador que resuelven el puzle dentro del límite. */
  readonly solutions: number;
  /** Una de ellas (de las más cortas en intenciones, en orden determinista); null si no hay. */
  readonly solution: readonly Intent[] | null;
  /** Posiciones distintas exploradas. */
  readonly nodes: number;
  /** La búsqueda se cortó por maxNodes: el resultado no es concluyente. */
  readonly exhausted: boolean;
}

export interface SolveOptions {
  /** Límite de activaciones propias; por defecto, el del puzle. */
  readonly limit?: number;
  readonly maxNodes?: number;
  /**
   * Para en la primera solución (DEC-050): responde «¿tiene solución?» sin contar todas. Las intenciones se
   * prueban en orden prometedor (atacar y lanzar primero; luego mover, de más cerca a más lejos de los
   * objetivos). Con esta opción, `solutions` vale 0 o 1 y `solution` no tiene por qué ser la más corta.
   * Una respuesta negativa es igual de exhaustiva que sin la opción.
   */
  readonly firstOnly?: boolean;
  /**
   * Intenciones prohibidas al jugador (DEC-050): sirve para comprobar que la idea que enseña un puzle es
   * necesaria (p. ej., sin «esperar» o sin atacar cuerpo a cuerpo no hay solución).
   */
  readonly forbid?: (state: MatchState, intent: Intent) => boolean;
}

const MOTIVO_PROHIBIDA: Record<string, string> = {
  Charge: "En este puzle no se puede cargar («¡A por ellos!»)",
  Wait: "En este puzle no se puede esperar",
};

/**
 * Motivo por el que el puzle no permite una intención (DEC-050: campo «prohibidas»); null si la permite.
 * Lo usan el solucionador y la conexión local del modo puzle, para que ambos jueguen con las mismas reglas.
 */
export function puzzleForbidden(puzzle: Puzzle, intent: Intent): string | null {
  if (!puzzle.prohibidas?.some((t) => t === intent.type)) return null;
  return MOTIVO_PROHIBIDA[intent.type] ?? "En este puzle no se permite esa acción";
}

/** Casillas de las unidades rivales que hay que eliminar (las del objetivo). */
function objectiveCells(puzzle: Puzzle, state: MatchState): (readonly [number, number])[] {
  const o = puzzle.objective;
  const ids =
    o.kind === "eliminar"
      ? o.targets
      : state.unitOrder.filter((id) => state.units[id]?.side === "B");
  return ids
    .map((id) => state.units[id])
    .filter((u): u is UnitState => !!u?.alive)
    .map((u) => u.pos);
}

/** Orden prometedor para la búsqueda que para en la primera solución: golpes, movimientos cercanos, resto. */
function promising(puzzle: Puzzle, state: MatchState, intents: Intent[]): Intent[] {
  const goals = objectiveCells(puzzle, state);
  const near = (c: readonly [number, number]) =>
    goals.reduce((m, g) => Math.min(m, Math.abs(g[0] - c[0]) + Math.abs(g[1] - c[1])), 99);
  const rank = (i: Intent) => {
    if (i.type === "Attack" || i.type === "Cast") return 0;
    if (i.type === "Move") return 1 + near(i.to);
    return i.type === "Charge" ? 200 : 300;
  };
  return intents
    .map((intent, idx) => ({ intent, idx, r: rank(intent) }))
    .sort((a, b) => a.r - b.r || a.idx - b.idx)
    .map((x) => x.intent);
}

/**
 * Búsqueda exhaustiva en profundidad con tabla de transposición. Podas: (1) posiciones repetidas (misma
 * partida, mismas activaciones gastadas) se resuelven una vez; (2) intenciones que dejan exactamente la
 * misma posición (esperar y cerrar sin haber actuado) cuentan como una; (3) no se explora más allá del
 * límite ni de una posición ya decidida.
 */
export function solvePuzzle(
  catalog: Catalog,
  map: GameMap,
  source: Puzzle,
  opts: SolveOptions = {},
): PuzzleSolution {
  const puzzle: Puzzle = { ...source, limit: opts.limit ?? source.limit };
  const maxNodes = opts.maxNodes ?? 400_000;
  interface Entry {
    readonly count: number;
    readonly path: readonly Intent[] | null;
  }
  const memo = new Map<string, Entry>();
  let exhausted = false;
  const keyOf = (s: MatchState, used: number) =>
    JSON.stringify([used, s.units, s.stack, s.active, s.rng, s.time, s.nextSeq, s.status]);

  const search = (state: MatchState, used: number): Entry => {
    const status = puzzleStatus(puzzle, state, used);
    if (status === "resuelto") return { count: 1, path: [] };
    if (status === "fallado") return { count: 0, path: null };
    const self = activeUnit(state);
    if (!self || self.side !== "A") return { count: 0, path: null };
    const key = keyOf(state, used);
    const known = memo.get(key);
    if (known) return known;
    if (memo.size >= maxNodes) {
      exhausted = true;
      return { count: 0, path: null };
    }
    memo.set(key, { count: 0, path: null }); // marca de visita (no hay ciclos: el tiempo solo avanza)
    let count = 0;
    let path: readonly Intent[] | null = null;
    const children = new Set<string>();
    let intents = playerIntents(state, catalog, self);
    intents = intents.filter((i) => puzzleForbidden(puzzle, i) === null);
    if (opts.forbid) intents = intents.filter((i) => !opts.forbid?.(state, i));
    if (opts.firstOnly) intents = promising(puzzle, state, intents);
    for (const intent of intents) {
      if (opts.firstOnly && count > 0) break;
      const r = step(state, intent, catalog);
      if (!r.ok) continue;
      const next = settle(catalog, puzzle, r.state, used + playerActivations(r.events, r.state));
      const childKey = keyOf(next.state, next.used);
      if (children.has(childKey)) continue;
      children.add(childKey);
      const sub = search(next.state, next.used);
      count += sub.count;
      // Se queda la solución con menos intenciones (la más fácil de leer en «Ver solución»).
      if (sub.path && (!path || sub.path.length + 1 < path.length)) path = [intent, ...sub.path];
    }
    const entry = { count, path };
    memo.set(key, entry);
    return entry;
  };

  const first = puzzleInitialState(catalog, map, puzzle);
  const start = settle(catalog, puzzle, first, startUsed(first));
  const r = search(start.state, start.used);
  return {
    solvable: r.count > 0,
    solutions: r.count,
    solution: r.path,
    nodes: memo.size,
    exhausted,
  };
}

/** Activaciones propias ya empezadas en el estado inicial (1 si abre el jugador). */
export function startUsed(state: MatchState): number {
  const a = activeUnit(state);
  return a?.side === "A" ? 1 : 0;
}

const cellText = (c: readonly [number, number]) => `(${c[0]},${c[1]})`;

/** Describe una intención en texto para «Ver solución». */
export function describeIntent(catalog: Catalog, state: MatchState, intent: Intent): string {
  const u = state.units[intent.unitId];
  const who = `${u?.name ?? intent.unitId} (${intent.unitId})`;
  const at = (c: readonly [number, number]) => {
    const t = state.unitOrder
      .map((id) => state.units[id])
      .find((x) => x?.alive && x.pos[0] === c[0] && x.pos[1] === c[1]);
    return t ? `${t.name} (${t.id}) en ${cellText(c)}` : cellText(c);
  };
  switch (intent.type) {
    case "Move":
      return `${who}: mover a ${cellText(intent.to)}`;
    case "Attack":
      return `${who}: atacar con ${catalog.weapons[intent.actionId]?.name ?? intent.actionId} a ${at(intent.target)}`;
    case "Cast":
      return `${who}: lanzar ${catalog.spells[intent.spellId]?.name ?? intent.spellId} sobre ${at(intent.target)}`;
    case "Charge":
      return `${who}: «¡A por ellos!»`;
    case "Wait":
      return `${who}: esperar`;
    case "EndActivation":
      return `${who}: terminar la activación`;
  }
}

/** La solución en texto, paso a paso, reproduciéndola sobre el motor. */
export function solutionText(
  catalog: Catalog,
  map: GameMap,
  puzzle: Puzzle,
  solution: readonly Intent[],
): string[] {
  const first = puzzleInitialState(catalog, map, puzzle);
  let cur = settle(catalog, puzzle, first, startUsed(first));
  const out: string[] = [];
  for (const intent of solution) {
    out.push(describeIntent(catalog, cur.state, intent));
    const r = step(cur.state, intent, catalog);
    if (!r.ok) break;
    cur = settle(catalog, puzzle, r.state, cur.used + playerActivations(r.events, r.state));
  }
  return out;
}
