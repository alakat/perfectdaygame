// T2.2: arranque del servidor (Fastify + Colyseus en el mismo puerto, DEC-029).
import { configFromEnv } from "./config";
import { createGameServer } from "./game-server";

const server = await createGameServer(configFromEnv());
await server.listen();

const stop = async (signal: string) => {
  console.log(`[${new Date().toISOString()}] ${signal}: cerrando salas y guardando registros`);
  await server.close();
  process.exit(0);
};
process.once("SIGTERM", () => void stop("SIGTERM"));
process.once("SIGINT", () => void stop("SIGINT"));
