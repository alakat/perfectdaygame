// Ola 1, carril C (DEC-046): rutas HTTP de la clasificación (contrato en packages/protocol/src/ranking.ts).
// GET /ranking es pública, como el historial de publicaciones (los alias ya son visibles en el lobby, DEC-016);
// GET /ranking/me exige sesión.
import type { FastifyInstance } from "fastify";
import {
  RANKING_LIMIT_DEFAULT,
  RANKING_LIMIT_MAX,
  RANKING_ROUTES,
  clampLimit,
  type MyRanking,
  type RankingEntry,
} from "@perfectday/protocol";
import type { Accounts } from "../auth/accounts";
import { requireUser } from "../auth/routes";
import type { RankingService } from "./RankingService";

export interface RankingDeps {
  readonly accounts: Accounts;
  readonly ranking: RankingService;
}

/** Registra las rutas en un ámbito que ya tiene el plugin de cookies (authRoutes). */
export async function rankingRoutes(app: FastifyInstance, deps: RankingDeps): Promise<void> {
  const auth = requireUser(deps.accounts);

  app.get<{ Querystring: { limit?: string } }>(
    RANKING_ROUTES.ranking,
    async (req): Promise<RankingEntry[]> =>
      deps.ranking.top(clampLimit(req.query.limit, RANKING_LIMIT_DEFAULT, RANKING_LIMIT_MAX)),
  );

  app.get(RANKING_ROUTES.mine, { preHandler: auth }, async (req): Promise<MyRanking> => {
    const u = req.sessionUser;
    return deps.ranking.mine(u?.id ?? "", u?.alias ?? "");
  });
}
