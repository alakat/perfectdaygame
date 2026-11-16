import Fastify, { type FastifyInstance } from "fastify";
import { HealthSchema, PROTOCOL_VERSION, type Health } from "@perfectday/protocol";
import { RULES_CORE_VERSION } from "@perfectday/rules-core";

/** Aplicación HTTP sin escuchar (testeable con inject). Colyseus comparte su http.Server: ver game-server.ts (DEC-029). */
export function buildApp(): FastifyInstance {
  const app = Fastify({ logger: false });
  app.get("/health", async (): Promise<Health> =>
    HealthSchema.parse({
      status: "ok",
      service: "perfectday-server",
      protocol: PROTOCOL_VERSION,
      rulesCore: RULES_CORE_VERSION,
    }),
  );
  return app;
}
