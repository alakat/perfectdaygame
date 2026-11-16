import Fastify, { type FastifyInstance } from "fastify";
import { HealthSchema, PROTOCOL_VERSION, type Health } from "@perfectday/protocol";
import { RULES_CORE_VERSION } from "@perfectday/rules-core";

/** Construye la aplicación sin escuchar (testeable con inject). Colyseus se integra en F2 tras el spike (DEC-002). */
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
