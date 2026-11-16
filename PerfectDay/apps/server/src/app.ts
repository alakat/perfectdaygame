import Fastify, { type FastifyInstance } from "fastify";
import { HealthSchema, PROTOCOL_VERSION, type Health } from "@perfectday/protocol";
import { RULES_CORE_VERSION } from "@perfectday/rules-core";
import { authRoutes, type AuthDeps } from "./auth/routes";

/**
 * Aplicación HTTP sin escuchar (testeable con inject). Colyseus comparte su http.Server: ver game-server.ts (DEC-029).
 * Con `auth` se montan las rutas de cuentas de T3.1 (DEC-017).
 */
export function buildApp(auth?: AuthDeps): FastifyInstance {
  const app = Fastify({ logger: false, bodyLimit: 16 * 1024 });
  app.get("/health", async (): Promise<Health> =>
    HealthSchema.parse({
      status: "ok",
      service: "perfectday-server",
      protocol: PROTOCOL_VERSION,
      rulesCore: RULES_CORE_VERSION,
    }),
  );
  if (auth) void app.register(async (scope) => authRoutes(scope, auth));
  return app;
}
