// Ola 1, carril C (DEC-046): clasificación por puntuación Elo. Fórmula pura (la usan el servidor y el servidor falso
// del cliente) y contrato de las rutas HTTP (mismo prefijo que las cuentas; detrás de nginx/Vite cuelgan de /api):
// GET /ranking?limit=N → RankingEntry[] (pública; 20 por defecto, 50 como máximo)
// GET /ranking/me      → MyRanking | 401 (con sesión)
import { z } from "zod";

/** Puntuación con la que empieza toda cuenta. */
export const ELO_INITIAL = 1000;
/** Factor K: máximo de puntos que cambian de manos en una partida. */
export const ELO_K = 32;

export const RANKING_LIMIT_DEFAULT = 20;
export const RANKING_LIMIT_MAX = 50;

export const RANKING_ROUTES = {
  ranking: "/ranking",
  mine: "/ranking/me",
} as const;

/** Resultado de una partida para el bando A: 1 = gana A, 0 = gana B, 0.5 = empate. */
export type EloScore = 0 | 0.5 | 1;

/** Probabilidad esperada de victoria de quien tiene `rating` frente a `opponent` (Elo estándar, escala 400). */
export function eloExpected(rating: number, opponent: number): number {
  return 1 / (1 + 10 ** ((opponent - rating) / 400));
}

/**
 * Variación de la puntuación de A y de B tras una partida. Suma cero: lo que gana uno lo pierde el otro (se
 * redondea la variación de A y la de B es su opuesta), así la puntuación total del sistema no cambia.
 */
export function eloDelta(
  ratingA: number,
  ratingB: number,
  scoreA: EloScore,
  k: number = ELO_K,
): { readonly a: number; readonly b: number } {
  const a = Math.round(k * (scoreA - eloExpected(ratingA, ratingB)));
  // `a + 0` evita el -0 de Math.round cuando la variación es nula.
  return { a: a + 0, b: -a + 0 };
}

/** Texto de una variación de puntuación para la interfaz: «+16», «−12» (signo menos tipográfico) o «0». */
export function formatEloDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `−${-delta}`;
  return "0";
}

/** Límite efectivo de una ruta de lista: por defecto si falta o no es válido, y nunca por encima del máximo. */
export function clampLimit(raw: string | undefined, def: number, max: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : def;
}

export const RankingEntrySchema = z.strictObject({
  /** Posición en la clasificación (1 = primera). */
  position: z.int().min(1),
  alias: z.string(),
  rating: z.int(),
  wins: z.int().min(0),
  losses: z.int().min(0),
  draws: z.int().min(0),
  /** Partidas puntuadas (victorias + derrotas + empates). */
  games: z.int().min(0),
});
export type RankingEntry = z.infer<typeof RankingEntrySchema>;
/** De la primera posición a la última. */
export const RankingResponseSchema = z.array(RankingEntrySchema);

/** Última partida puntuada de un jugador y lo que cambió su puntuación. */
export const RatedMatchSummarySchema = z.strictObject({
  matchId: z.string(),
  delta: z.int(),
  /** Puntuación tras la partida. */
  rating: z.int(),
  result: z.enum(["victoria", "derrota", "empate"]),
  ratedAt: z.string(),
});
export type RatedMatchSummary = z.infer<typeof RatedMatchSummarySchema>;

export const MyRankingSchema = z.strictObject({
  /** null mientras no se haya jugado ninguna partida puntuada (no se aparece en la clasificación). */
  position: z.int().min(1).nullable(),
  alias: z.string(),
  rating: z.int(),
  wins: z.int().min(0),
  losses: z.int().min(0),
  draws: z.int().min(0),
  games: z.int().min(0),
  last: RatedMatchSummarySchema.nullable(),
});
export type MyRanking = z.infer<typeof MyRankingSchema>;
