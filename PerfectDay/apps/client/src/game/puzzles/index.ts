/**
 * Puzles tácticos del cliente (DEC-050): carga y validación de los datos, conexión local de un puzle,
 * solución en texto y progreso (pendiente/resuelto) en localStorage con try/catch.
 */
import {
  applyPuzzlePv,
  type FalloPuzle,
  puzzleArmies,
  puzzleForbidden,
  solutionText,
  solvePuzzle,
  type PuzzleSolution,
} from "@perfectday/ai";
import { parsePuzzle, type Catalog, type GameMap, type Puzzle } from "@perfectday/content";
import type { Intent } from "@perfectday/rules-core";
import type { LocalConnectionOptions } from "../../net/LocalConnection";
import type { StorageLike } from "../dailyChallenge";
import { bundledMaps } from "../maps";
import { loadContent, type MatchOptions } from "../setup";
import data from "./puzzles.json";
import dataV2 from "./puzzles.v2.json";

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

/**
 * Datos de los puzles para un catálogo (DEC-096): un puzle fija PV iniciales y trae su solución precalculada, y
 * las dos cosas dependen de la escala y de la fórmula de daño. Con la reescala (pieza D-3) se usan los de
 * `puzzles.v2.json`; con las reglas originales, los de `puzzles.json`, que no se tocan.
 */
export function puzzleDataFor(catalog: Pick<Catalog, "rules">): unknown {
  return catalog.rules.reglas?.piezas.d3 ? dataV2 : data;
}

/** Puzles empaquetados con el cliente, en orden de dificultad creciente. */
export function bundledPuzzles(): PuzzleSet {
  cache ??= loadPuzzles(puzzleDataFor(loadContent().catalog), new Set(bundledMaps().keys()));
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
    forbid: (intent) => puzzleForbidden(puzzle, intent),
  };
}

export interface SolvedPuzzle extends PuzzleSolution {
  /** La solución paso a paso, en texto. */
  readonly steps: readonly string[];
}

/**
 * Solución guardada en los datos del puzle (DEC-050): «Ver solución» solo la reproduce sobre el motor para
 * describirla (unas pocas intenciones), sin buscar en el hilo principal. null si el puzle no la trae.
 */
export function storedSolution(puzzle: Puzzle): SolvedPuzzle | null {
  const s = puzzle.solved;
  if (!s) return null;
  const { catalog } = loadContent();
  const solution = s.solution as readonly Intent[];
  return {
    solvable: true,
    solutions: s.solutions,
    solution,
    nodes: s.nodes,
    exhausted: false,
    steps: solutionText(catalog, puzzleMap(puzzle), puzzle, solution),
  };
}

/** Dificultad de 1 a 3 estrellas según el tamaño del árbol de búsqueda del solucionador (DEC-050). */
export function puzzleStars(puzzle: Puzzle): 1 | 2 | 3 {
  const n = puzzle.solved?.nodes ?? 0;
  if (n >= 2_000) return 3;
  if (n >= 100) return 2;
  return 1;
}

/** El puzle que sigue en la lista (dificultad creciente); null si es el último. */
export function nextPuzzle(puzzle: Puzzle): Puzzle | null {
  const list = bundledPuzzles().puzzles;
  const i = list.findIndex((p) => p.id === puzzle.id);
  return i >= 0 ? (list[i + 1] ?? null) : null;
}

/** Busca la solución con el solucionador (tests y regeneración de los datos; no se usa en la interfaz). */
export function solveBundled(puzzle: Puzzle): SolvedPuzzle {
  const { catalog } = loadContent();
  const map = puzzleMap(puzzle);
  const r = solvePuzzle(catalog, map, puzzle);
  return { ...r, steps: r.solution ? solutionText(catalog, map, puzzle, r.solution) : [] };
}

/**
 * Nombre de una unidad enemiga del puzle por su id de partida («B1»…): el de catálogo; si hay varias con el mismo
 * nombre, numeradas («Soldado 2»). Ola 4, A-23: el jugador no ve códigos.
 */
export function nombreObjetivo(puzzle: Puzzle, id: string): string {
  const { catalog } = loadContent();
  const i = Number(id.slice(1)) - 1;
  const u = id.startsWith("B") ? puzzle.enemy[i] : undefined;
  const nombre = u ? catalog.units[u.unitId]?.name : undefined;
  if (!u || !nombre) return "unidad";
  const iguales = puzzle.enemy.filter((e) => catalog.units[e.unitId]?.name === nombre);
  if (iguales.length === 1) return nombre;
  return `${nombre} ${puzzle.enemy.slice(0, i + 1).filter((e) => catalog.units[e.unitId]?.name === nombre).length}`;
}

export function objectiveText(puzzle: Puzzle): string {
  const o = puzzle.objective;
  const n = puzzle.limit === 1 ? "1 activación" : `${puzzle.limit} activaciones`;
  if (o.kind === "eliminar-todas") return `Elimina a todas las unidades enemigas en ${n}.`;
  // Ola 4, A-23: el objetivo por su nombre («Elimina a Arquero»), no por su código («B1»).
  const names = o.targets.map((t) => nombreObjetivo(puzzle, t));
  return `Elimina a ${names.join(" y ")} en ${n}.`;
}

/**
 * Ola 4, A-23 (DEC-115 propuesta): por qué se falló el puzle, a partir de `puzzleFailure` del núcleo: la causa y
 * quién del objetivo sigue en pie con su vida. "" si no hay fallo.
 */
export function textoFallo(puzzle: Puzzle, fallo: FalloPuzle | null): string {
  if (!fallo) return "";
  const causa =
    fallo.causa === "limite"
      ? puzzle.limit === 1
        ? "Se acabó tu única activación sin cumplir el objetivo."
        : `Se acabaron tus ${puzzle.limit} activaciones sin cumplir el objetivo.`
      : fallo.causa === "derrota"
        ? `El rival acabó con tu ${fallo.propiasCaidas === 1 ? "unidad" : "compañía"} antes de cumplir el objetivo.`
        : "La partida terminó sin cumplir el objetivo.";
  const enPie = fallo.enPie
    .map((u) => `${nombreObjetivo(puzzle, u.id)} (${u.pv} de ${u.maxPv} PV)`)
    .join(", ");
  return `${causa} ${fallo.enPie.length === 1 ? "Sigue en pie" : "Siguen en pie"}: ${enPie}.`;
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
