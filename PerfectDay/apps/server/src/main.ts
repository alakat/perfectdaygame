// T2.2: arranque del servidor (Fastify + Colyseus en el mismo puerto, DEC-029).
// F3: la configuración aborta el arranque si es peligrosa (PD_AUTH_FAKE=1 o sin secreto en producción, DEC-017).
import { configFromEnv, type ServerConfig } from "./config";
import { createGameServer } from "./game-server";

let config: ServerConfig;
try {
  config = configFromEnv();
} catch (e) {
  console.error(`[${new Date().toISOString()}] ARRANQUE ABORTADO: ${(e as Error).message}`);
  process.exit(1);
}
const server = await createGameServer(config);
await server.listen();

const stop = async (signal: string) => {
  console.log(`[${new Date().toISOString()}] ${signal}: cerrando salas y guardando registros`);
  await server.close();
  process.exit(0);
};
process.once("SIGTERM", () => void stop("SIGTERM"));
process.once("SIGINT", () => void stop("SIGINT"));
