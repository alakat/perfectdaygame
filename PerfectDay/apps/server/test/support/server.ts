// Servidor real en memoria para los tests de integración (puerto efímero, ventana de reconexión de 2 s).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ServerConfig } from "../../src/config";
import { createGameServer, type GameServer } from "../../src/game-server";

export interface TestServer {
  readonly gs: GameServer;
  readonly url: string;
  readonly serverLog: string[];
  readonly logDir: string;
}

export async function startTestServer(over: Partial<ServerConfig> = {}): Promise<TestServer> {
  const logDir = mkdtempSync(join(tmpdir(), "pd-matches-"));
  const serverLog: string[] = [];
  const gs = await createGameServer(
    {
      port: 0,
      host: "127.0.0.1",
      reconnectWindowS: 2, // HU-023: 120 s en producción, 2 s en tests
      matchLogDir: logDir,
      snapshotEvery: 20,
      pingIntervalMs: 1000,
      pingMaxRetries: 2,
      allowSeedOption: true, // los tests fijan la semilla (DEC-008: en producción no)
      ...over,
    },
    (l) => serverLog.push(`[${new Date().toISOString()}] ${l}`),
  );
  await gs.listen();
  return { gs, url: `http://127.0.0.1:${gs.port()}`, serverLog, logDir };
}
