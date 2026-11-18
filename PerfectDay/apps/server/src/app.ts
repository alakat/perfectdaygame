import Fastify, { type FastifyInstance } from "fastify";
import { HealthSchema, PROTOCOL_VERSION, type Health } from "@perfectday/protocol";
import { RULES_CORE_VERSION } from "@perfectday/rules-core";
import { authRoutes, type AuthDeps } from "./auth/routes";
import { rankingRoutes } from "./ranking/routes";
import type { RankingService } from "./ranking/RankingService";
import { unitRoutes, type UnitDeps } from "./units/routes";

/**
 * Aplicación HTTP sin escuchar (testeable con inject). Colyseus comparte su http.Server: ver game-server.ts (DEC-029).
 * Con `auth` se montan las rutas de cuentas de T3.1 (DEC-017); con `units`, las de unidades y catálogo de F4 (DEC-036,
 * DEC-037); con `ranking`, las de la clasificación (Ola 1, DEC-046).
 */
export function buildApp(
  auth?: AuthDeps,
  units?: Omit<UnitDeps, "accounts">,
  ranking?: RankingService,
): FastifyInstance {
  const app = Fastify({ logger: false, bodyLimit: 16 * 1024 });
  app.get("/health", async (): Promise<Health> =>
    HealthSchema.parse({
      status: "ok",
      service: "perfectday-server",
      protocol: PROTOCOL_VERSION,
      rulesCore: RULES_CORE_VERSION,
    }),
  );
  if (auth) {
    void app.register(async (scope) => {
      await authRoutes(scope, auth);
      // F4 (ESP-006 T4.1): rutas de unidades y catálogo en un ámbito hijo (hereda las cookies de sesión; su
      // manejador de errores no afecta a las cuentas). Mismo prefijo que las cuentas.
      if (units) {
        await scope.register(async (child) =>
          unitRoutes(child, { ...units, accounts: auth.accounts }),
        );
      }
      // DEC-046: clasificación, en su propio ámbito hijo.
      if (ranking) {
        await scope.register(async (child) =>
          rankingRoutes(child, { ranking, accounts: auth.accounts }),
        );
      }
    });
  }
  return app;
}
