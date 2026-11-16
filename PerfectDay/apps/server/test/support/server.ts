// Servidor real en memoria para los tests de integración: puerto efímero, SQLite en memoria, proveedor de identidad
// FALSO (DEC-017: solo en tests), ventana de reconexión de 2 s y tiempos límite de preparación largos salvo que el
// test los acorte.
import { DEFAULT_PREP_TIMEOUTS_S, type ServerConfig, type TimedPhase } from "../../src/config";
import { createGameServer, type GameServer, type GameServerExtras } from "../../src/game-server";

export interface TestServer {
  readonly gs: GameServer;
  readonly url: string;
  readonly serverLog: string[];
}

export const TEST_SECRET = "secreto-de-pruebas-perfectday-0123456789abcdef";

export interface TestServerOptions extends Partial<Omit<ServerConfig, "auth" | "prepTimeoutsMs">> {
  readonly auth?: Partial<ServerConfig["auth"]>;
  readonly prepTimeoutsMs?: Partial<Record<TimedPhase, number>>;
}

export function testConfig(over: TestServerOptions = {}): ServerConfig {
  const { auth, prepTimeoutsMs, ...rest } = over;
  return {
    port: 0,
    host: "127.0.0.1",
    reconnectWindowS: 2, // HU-023: 120 s en producción, 2 s en tests
    dbFile: ":memory:",
    snapshotEvery: 20,
    pingIntervalMs: 1000,
    pingMaxRetries: 2,
    allowSeedOption: true, // los tests fijan la semilla (DEC-008: en producción no)
    chatMax: 5,
    chatWindowMs: 10_000,
    aiDelayMs: 0,
    ...rest,
    prepTimeoutsMs: {
      ...(Object.fromEntries(
        Object.entries(DEFAULT_PREP_TIMEOUTS_S).map(([k, s]) => [k, s * 1000]),
      ) as Record<TimedPhase, number>),
      ...prepTimeoutsMs,
    },
    auth: {
      publicUrl: "http://localhost:5173",
      apiPrefix: "/api",
      sessionSecret: TEST_SECRET,
      sessionTtlH: 1,
      gameTokenTtlS: 300,
      google: null,
      discord: null,
      fake: true,
      production: false,
      ...auth,
    },
  };
}

export async function startTestServer(
  over: TestServerOptions = {},
  extras: GameServerExtras = {},
): Promise<TestServer> {
  const serverLog: string[] = [];
  const gs = await createGameServer(
    testConfig(over),
    (l) => serverLog.push(`[${new Date().toISOString()}] ${l}`),
    extras,
  );
  await gs.listen();
  return { gs, url: `http://127.0.0.1:${gs.port()}`, serverLog };
}
