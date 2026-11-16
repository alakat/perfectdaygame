// T2.2: configuración del servidor por variables de entorno (valores por defecto de producción).
import { resolve } from "node:path";

export interface ServerConfig {
  readonly port: number;
  readonly host: string;
  /** Ventana de reconexión en segundos (HU-023: 120 s por defecto). */
  readonly reconnectWindowS: number;
  /** Directorio del volcado JSON de los registros de partida (SQLite en F3). */
  readonly matchLogDir: string;
  /** Instantánea cada N eventos para la resincronización. */
  readonly snapshotEvery: number;
  /** Heartbeat del WebSocket (HU-023): ping cada N ms; se corta tras M pings sin respuesta. */
  readonly pingIntervalMs: number;
  readonly pingMaxRetries: number;
  /** Directorio del contenido (catalog.json + maps/). Por defecto packages/content/data. */
  readonly contentDir?: string;
  /** DEC-008: permitir elegir la semilla al crear sala (solo desarrollo y tests; PD_ALLOW_SEED=1). */
  readonly allowSeedOption: boolean;
}

const num = (v: string | undefined, def: number) => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) ? n : def;
};

export function configFromEnv(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  return {
    port: num(env.PORT, 2567),
    host: env.HOST ?? "0.0.0.0",
    reconnectWindowS: num(env.PD_RECONNECT_WINDOW_S, 120),
    matchLogDir: resolve(env.PD_MATCH_LOG_DIR ?? "data/matches"),
    snapshotEvery: num(env.PD_SNAPSHOT_EVERY, 50),
    pingIntervalMs: num(env.PD_PING_INTERVAL_MS, 3000),
    pingMaxRetries: num(env.PD_PING_MAX_RETRIES, 2),
    allowSeedOption: env.PD_ALLOW_SEED === "1",
    ...(env.PD_CONTENT_DIR ? { contentDir: env.PD_CONTENT_DIR } : {}),
  };
}
