// Ola 1, carril C (DEC-046): clasificación por puntuación Elo. Tablas `ratings` (una fila por cuenta que ha jugado
// alguna partida puntuada) y `rated_matches` (una fila por partida puntuada: su clave primaria es lo que impide
// puntuar dos veces la misma partida). Todo con node:sqlite síncrono dentro de una transacción: atómico (DEC-003:
// solo el servidor decide el resultado y la puntuación).
import type { DatabaseSync } from "node:sqlite";
import {
  ELO_INITIAL,
  eloDelta,
  type EloScore,
  type MyRanking,
  type RankingEntry,
  type RatedMatchSummary,
} from "@perfectday/protocol";

export interface RateInput {
  readonly matchId: string;
  /** Cuentas de los asientos A y B (dos personas distintas; nunca la IA). */
  readonly userA: string;
  readonly userB: string;
  /** Bando ganador, o null si hubo empate. */
  readonly winner: "A" | "B" | null;
}

export interface RatedMatch {
  readonly matchId: string;
  readonly winner: "A" | "B" | null;
  readonly a: { readonly userId: string; readonly delta: number; readonly rating: number };
  readonly b: { readonly userId: string; readonly delta: number; readonly rating: number };
}

interface RatingRow {
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  games: number;
}

interface RankedRow extends RatingRow {
  alias: string;
}

const ORDER = "r.rating DESC, r.wins DESC, r.games ASC, u.alias_key ASC";

export class RankingService {
  constructor(
    private readonly raw: DatabaseSync,
    private readonly log: (line: string) => void = () => undefined,
  ) {}

  /** Puntuación actual de una cuenta (la inicial si aún no ha jugado ninguna partida puntuada). */
  ratingOf(userId: string): number {
    return this.row(userId)?.rating ?? ELO_INITIAL;
  }

  private row(userId: string): RatingRow | undefined {
    return this.raw
      .prepare("SELECT rating, wins, losses, draws, games FROM ratings WHERE user_id = ?")
      .get(userId) as RatingRow | undefined;
  }

  /**
   * Puntúa una partida terminada entre dos personas. Devuelve null (sin cambiar nada) si esa partida ya estaba
   * puntuada o si los dos asientos son la misma cuenta. Transacción única: o se anotan la partida y las dos
   * puntuaciones, o nada.
   */
  rate(input: RateInput): RatedMatch | null {
    if (input.userA === input.userB) return null;
    const now = new Date().toISOString();
    this.raw.exec("BEGIN IMMEDIATE");
    try {
      const ratingA = this.ratingOf(input.userA);
      const ratingB = this.ratingOf(input.userB);
      const score: EloScore = input.winner === "A" ? 1 : input.winner === "B" ? 0 : 0.5;
      const d = eloDelta(ratingA, ratingB, score);
      const inserted = this.raw
        .prepare(
          `INSERT OR IGNORE INTO rated_matches
             (match_id, user_a, user_b, winner, delta_a, delta_b, rating_a, rating_b, rated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          input.matchId,
          input.userA,
          input.userB,
          input.winner,
          d.a,
          d.b,
          ratingA + d.a,
          ratingB + d.b,
          now,
        );
      if (inserted.changes === 0) {
        this.raw.exec("ROLLBACK");
        return null;
      }
      const upsert = this.raw.prepare(
        `INSERT INTO ratings (user_id, rating, wins, losses, draws, games, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)
         ON CONFLICT (user_id) DO UPDATE SET
           rating = excluded.rating,
           wins = wins + excluded.wins,
           losses = losses + excluded.losses,
           draws = draws + excluded.draws,
           games = games + 1,
           updated_at = excluded.updated_at`,
      );
      const apply = (userId: string, rating: number, s: EloScore) =>
        upsert.run(userId, rating, s === 1 ? 1 : 0, s === 0 ? 1 : 0, s === 0.5 ? 1 : 0, now);
      apply(input.userA, ratingA + d.a, score);
      apply(input.userB, ratingB + d.b, (1 - score) as EloScore);
      this.raw.exec("COMMIT");
      this.log(
        `clasificación: partida ${input.matchId} puntuada (gana ${input.winner ?? "nadie"}; A ${ratingA}→${ratingA + d.a}, B ${ratingB}→${ratingB + d.b})`,
      );
      return {
        matchId: input.matchId,
        winner: input.winner,
        a: { userId: input.userA, delta: d.a, rating: ratingA + d.a },
        b: { userId: input.userB, delta: d.b, rating: ratingB + d.b },
      };
    } catch (e) {
      this.raw.exec("ROLLBACK");
      throw e;
    }
  }

  /** Los `limit` primeros de la clasificación (solo cuentas con alguna partida puntuada). */
  top(limit: number): RankingEntry[] {
    const rows = this.raw
      .prepare(
        `SELECT u.alias AS alias, r.rating, r.wins, r.losses, r.draws, r.games
         FROM ratings r JOIN users u ON u.id = r.user_id
         ORDER BY ${ORDER} LIMIT ?`,
      )
      .all(limit) as unknown as RankedRow[];
    return rows.map((r, i) => ({
      position: i + 1,
      alias: r.alias,
      rating: r.rating,
      wins: r.wins,
      losses: r.losses,
      draws: r.draws,
      games: r.games,
    }));
  }

  /** Fila propia: posición (null sin partidas puntuadas), puntuación y última partida puntuada. */
  mine(userId: string, alias: string): MyRanking {
    const r = this.row(userId);
    let position: number | null = null;
    if (r) {
      const ids = this.raw
        .prepare(
          `SELECT r.user_id AS id FROM ratings r JOIN users u ON u.id = r.user_id ORDER BY ${ORDER}`,
        )
        .all() as unknown as { id: string }[];
      const at = ids.findIndex((x) => x.id === userId);
      position = at >= 0 ? at + 1 : null;
    }
    return {
      position,
      alias,
      rating: r?.rating ?? ELO_INITIAL,
      wins: r?.wins ?? 0,
      losses: r?.losses ?? 0,
      draws: r?.draws ?? 0,
      games: r?.games ?? 0,
      last: this.lastOf(userId),
    };
  }

  private lastOf(userId: string): RatedMatchSummary | null {
    const m = this.raw
      .prepare(
        `SELECT match_id, user_a, winner, delta_a, delta_b, rating_a, rating_b, rated_at
         FROM rated_matches WHERE user_a = ? OR user_b = ?
         ORDER BY rated_at DESC, rowid DESC LIMIT 1`,
      )
      .get(userId, userId) as
      | {
          match_id: string;
          user_a: string;
          winner: string | null;
          delta_a: number;
          delta_b: number;
          rating_a: number;
          rating_b: number;
          rated_at: string;
        }
      | undefined;
    if (!m) return null;
    const side = m.user_a === userId ? "A" : "B";
    return {
      matchId: m.match_id,
      delta: side === "A" ? m.delta_a : m.delta_b,
      rating: side === "A" ? m.rating_a : m.rating_b,
      result: m.winner === null ? "empate" : m.winner === side ? "victoria" : "derrota",
      ratedAt: m.rated_at,
    };
  }
}
