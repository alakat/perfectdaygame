/**
 * Puzles tácticos del cliente (DEC-050): carga y validación de los datos, conexión local de un puzle,
 * solución en texto y progreso (pendiente/resuelto) en localStorage con try/catch.
 */
import {
  applyPuzzlePv,
  puzzleArmies,
  solutionText,
  solvePuzzle,
  type PuzzleSolution,
} from "@perfectday/ai";
import { parsePuzzle, type GameMap, type Puzzle } from "@perfectday/content";
import type { LocalConnectionOptions } from "../../net/LocalConnection";
import type { StorageLike } from "../dailyChallenge";
import { bundledMaps } from "../maps";
import { loadContent, type MatchOptions } from "../setup";
import data from "./puzzles.json";

export interface RejectedPuzzle {
  readonly index: number;
  readonly errors: readonly string[];
}

export interface PuzzleSet {
  readonly puzzles: readonly Puzzle[];
  /** Entradas descartadas por datos inválidos (forma, id repetido o mapa desconocido). */
  readonly rejected: readonly RejectedPuzzle[];
}

/** Valida una lista de puzles en bruto: los inválidos se rechazan uno a uno, nunca lanza. */
export function loadPuzzles(raw: unknown, mapIds: ReadonlySet<string>): PuzzleSet {
  if (!Array.isArray(raw)) {
    return { puzzles: [], rejected: [{ index: -1, errors: ["se esperaba una lista de puzles"] }] };
  }
  const puzzles: Puzzle[] = [];
  const rejected: RejectedPuzzle[] = [];
  raw.forEach((item: unknown, index) => {
    const r = parsePuzzle(item);
    if (!r.ok) rejected.push({ index, errors: r.errors });
    else if (puzzles.some((p) => p.id === r.puzzle.id))
      rejected.push({ index, errors: [`id repetido: ${r.puzzle.id}`] });
    else if (!mapIds.has(r.puzzle.mapId))
      rejected.push({ index, errors: [`mapa desconocido: ${r.puzzle.mapId}`] });
    else puzzles.push(r.puzzle);
  });
  return { puzzles, rejected };
}

let cache: PuzzleSet | null = null;

/** Puzles empaquetados con el cliente, en orden de dificultad creciente. */
export function bundledPuzzles(): PuzzleSet {
  cache ??= loadPuzzles(data as unknown, new Set(bundledMaps().keys()));
  return cache;
}

export function puzzleById(id: string | null | undefined): Puzzle | null {
  return id ? (bundledPuzzles().puzzles.find((p) => p.id === id) ?? null) : null;
}

export function puzzleMap(puzzle: Puzzle): GameMap {
  const map = bundledMaps().get(puzzle.mapId);
  if (!map) throw new Error(`mapa desconocido: ${puzzle.mapId}`);
  return map;
}

/** Conexión local del puzle: posiciones y PV fijos, semilla del puzle y rival con la IA por defecto. */
export function puzzleConnectionOptions(
  puzzle: Puzzle,
  opts: Pick<MatchOptions, "aiDelayMs" | "rejectNext">,
): LocalConnectionOptions {
  return {
    catalog: loadContent().catalog,
    map: puzzleMap(puzzle),
    armies: puzzleArmies(puzzle),
    seed: puzzle.seed,
    controllers: { A: "humano", B: "ia" },
    aiDelayMs: opts.aiDelayMs,
    rejectNext: opts.rejectNext,
    prepare: (state) => applyPuzzlePv(state, puzzle),
  };
}

export interface SolvedPuzzle extends PuzzleSolution {
  /** La solución paso a paso, en texto. */
  readonly steps: readonly string[];
}

export function solveBundled(puzzle: Puzzle): SolvedPuzzle {
  const { catalog } = loadContent();
  const map = puzzleMap(puzzle);
  const r = solvePuzzle(catalog, map, puzzle);
  return { ...r, steps: r.solution ? solutionText(catalog, map, puzzle, r.solution) : [] };
}

export function objectiveText(puzzle: Puzzle): string {
  const o = puzzle.objective;
  const n = puzzle.limit === 1 ? "1 activación" : `${puzzle.limit} activaciones`;
  if (o.kind === "eliminar-todas") return `Elimina a todas las unidades enemigas en ${n}.`;
  const { catalog } = loadContent();
  const names = o.targets.map((t) => {
    const u = puzzle.enemy[Number(t.slice(1)) - 1];
    return `${(u && catalog.units[u.unitId]?.name) ?? "unidad"} (${t})`;
  });
  return `Elimina a ${names.join(" y ")} en ${n}.`;
}

export const PUZLES_STORAGE_KEY = "perfectday.puzles.v1";

/** id del puzle -> activaciones con las que se resolvió (la mejor marca). */
export type PuzzleProgress = Readonly<Record<string, number>>;

export function loadProgress(storage: StorageLike | null): PuzzleProgress {
  try {
    const raw = storage?.getItem(PUZLES_STORAGE_KEY);
    if (!raw) return {};
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null || Array.isArray(v)) return {};
    const out: Record<string, number> = {};
    for (const [k, n] of Object.entries(v)) {
      if (typeof n === "number" && Number.isInteger(n) && n > 0) out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

/** Apunta un puzle resuelto (se queda la mejor marca). Devuelve si se pudo guardar. */
export function markSolved(storage: StorageLike | null, id: string, activations: number): boolean {
  if (!storage) return false;
  try {
    const cur = loadProgress(storage);
    const best = Math.min(cur[id] ?? Infinity, activations);
    storage.setItem(PUZLES_STORAGE_KEY, JSON.stringify({ ...cur, [id]: best }));
    return true;
  } catch {
    return false;
  }
}
