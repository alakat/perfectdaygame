// Ola 1, carril C (DEC-047): unidades más usadas. Al empezar cada partida en línea se anota en `unit_uses` qué
// unidades PUBLICADAS (las que tienen versiones en unit_versions; las originales del catálogo base no) lleva el
// ejército de cada jugador humano. Una fila por (partida, jugador, unidad): llevar dos copias cuenta una vez y
// repetir la anotación de una partida no la duplica.
import type { DatabaseSync } from "node:sqlite";
import type { PopularUnit } from "@perfectday/protocol";
import type { CatalogService } from "./CatalogService";

export interface ArmyUse {
  readonly userId: string;
  readonly unitIds: readonly string[];
}

export class UsageService {
  constructor(
    private readonly raw: DatabaseSync,
    private readonly catalogs: CatalogService,
  ) {}

  /** Anota los usos de una partida. Devuelve cuántas filas nuevas se guardaron. Transacción única. */
  record(matchId: string, armies: readonly ArmyUse[]): number {
    const now = new Date().toISOString();
    const insert = this.raw.prepare(
      "INSERT OR IGNORE INTO unit_uses (match_id, user_id, unit_id, used_at) VALUES (?, ?, ?, ?)",
    );
    let saved = 0;
    this.raw.exec("BEGIN IMMEDIATE");
    try {
      for (const army of armies) {
        for (const unitId of new Set(army.unitIds)) {
          if (!this.catalogs.latest(unitId)) continue; // original del catálogo base: no cuenta
          saved += Number(insert.run(matchId, army.userId, unitId, now).changes);
        }
      }
      this.raw.exec("COMMIT");
    } catch (e) {
      this.raw.exec("ROLLBACK");
      throw e;
    }
    return saved;
  }

  /** Unidades publicadas más usadas: por partidas, después por jugadores distintos y por uso más reciente. */
  popular(limit: number): PopularUnit[] {
    const rows = this.raw
      .prepare(
        `SELECT unit_id, COUNT(DISTINCT match_id) AS matches, COUNT(DISTINCT user_id) AS players
         FROM unit_uses GROUP BY unit_id
         ORDER BY matches DESC, players DESC, MAX(used_at) DESC, unit_id ASC LIMIT ?`,
      )
      .all(limit) as unknown as { unit_id: string; matches: number; players: number }[];
    const out: PopularUnit[] = [];
    for (const r of rows) {
      const v = this.catalogs.latest(r.unit_id);
      if (!v) continue;
      out.push({
        unitId: r.unit_id,
        name: v.bundle.unit.name,
        authorAlias: v.bundle.unit.authorAlias ?? "",
        version: v.version,
        matches: r.matches,
        players: r.players,
      });
    }
    return out;
  }
}
