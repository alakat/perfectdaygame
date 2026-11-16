// T2.2 / F3: configuración del servidor por variables de entorno (valores por defecto de producción).
import { resolve } from "node:path";
import type { PrepPhase } from "@perfectday/protocol";

/** Fases de preparación con tiempo límite (REQ-032). ACEPTADO es instantánea; EN_PARTIDA y TERMINADA no tienen. */
export const TIMED_PHASES = [
  "LOBBY",
  "INVITADO",
  "EJERCITOS",
  "MAPA",
  "DESPLIEGUE",
  "LISTOS",
] as const satisfies readonly PrepPhase[];
export type TimedPhase = (typeof TIMED_PHASES)[number];

/** Tiempos límite por defecto en segundos (PD_PREP_<FASE>_S). */
export const DEFAULT_PREP_TIMEOUTS_S: Record<TimedPhase, number> = {
  LOBBY: 600,
  INVITADO: 60,
  EJERCITOS: 180,
  MAPA: 60,
  DESPLIEGUE: 120,
  LISTOS: 60,
};

export interface OAuthCredentials {
  readonly clientId: string;
  readonly clientSecret: string;
}

export interface AuthConfig {
  /** URL pública del sitio (la que ve el navegador), p. ej. https://perfectday.example. Sin barra final. */
  readonly publicUrl: string;
  /** Prefijo bajo el que el proxy (nginx/Vite) publica el servidor: "/api". */
  readonly apiPrefix: string;
  /** Secreto de firma de cookies y tokens de juego (obligatorio en producción). */
  readonly sessionSecret: string;
  readonly sessionTtlH: number;
  readonly gameTokenTtlS: number;
  readonly google: OAuthCredentials | null;
  readonly discord: OAuthCredentials | null;
  /** DEC-017: proveedor falso SOLO en desarrollo y tests (PD_AUTH_FAKE=1); prohibido con NODE_ENV=production. */
  readonly fake: boolean;
  readonly production: boolean;
}

export interface ServerConfig {
  readonly port: number;
  readonly host: string;
  /** Ventana de reconexión en segundos (HU-023: 120 s por defecto). */
  readonly reconnectWindowS: number;
  /** Fichero SQLite (usuarios, sesiones y registros de partida). ":memory:" en tests. */
  readonly dbFile: string;
  /** Instantánea cada N eventos para la resincronización. */
  readonly snapshotEvery: number;
  /** Heartbeat del WebSocket (HU-023): ping cada N ms; se corta tras M pings sin respuesta. */
  readonly pingIntervalMs: number;
  readonly pingMaxRetries: number;
  /** Directorio del contenido (catalog.json + maps/). Por defecto packages/content/data. */
  readonly contentDir?: string;
  /** DEC-008: permitir elegir la semilla al crear sala (solo desarrollo y tests; PD_ALLOW_SEED=1). */
  readonly allowSeedOption: boolean;
  readonly auth: AuthConfig;
  /** Tiempo límite por fase de preparación, en milisegundos (0 = sin límite). */
  readonly prepTimeoutsMs: Readonly<Record<TimedPhase, number>>;
  /** Chat (REQ-037): como mucho `chatMax` mensajes por jugador en `chatWindowMs`. */
  readonly chatMax: number;
  readonly chatWindowMs: number;
  /** Pausa del bot de IA antes de cada acción (legibilidad en el cliente; 0 en tests). */
  readonly aiDelayMs: number;
}

const num = (v: string | undefined, def: number) => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) ? n : def;
};

const creds = (id?: string, secret?: string): OAuthCredentials | null =>
  id && secret ? { clientId: id, clientSecret: secret } : null;

/** Lanza si la configuración es peligrosa (proveedor falso o secreto ausente en producción). */
export function configFromEnv(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const production = env.NODE_ENV === "production";
  const fake = env.PD_AUTH_FAKE === "1";
  // DEC-017: el proveedor falso nunca en producción. Se aborta el arranque, no se avisa sin más.
  if (production && fake) {
    throw new Error("PD_AUTH_FAKE=1 está prohibido con NODE_ENV=production (DEC-017)");
  }
  const secret = env.PD_SESSION_SECRET ?? "";
  if (production && secret.length < 32) {
    throw new Error("PD_SESSION_SECRET (≥ 32 caracteres) es obligatorio en producción");
  }
  const prepTimeoutsMs = Object.fromEntries(
    TIMED_PHASES.map((p) => [p, num(env[`PD_PREP_${p}_S`], DEFAULT_PREP_TIMEOUTS_S[p]) * 1000]),
  ) as Record<TimedPhase, number>;
  return {
    port: num(env.PORT, 2567),
    host: env.HOST ?? "0.0.0.0",
    reconnectWindowS: num(env.PD_RECONNECT_WINDOW_S, 120),
    dbFile:
      env.PD_DB_FILE === ":memory:"
        ? ":memory:"
        : resolve(env.PD_DB_FILE ?? "data/perfectday.sqlite"),
    snapshotEvery: num(env.PD_SNAPSHOT_EVERY, 50),
    pingIntervalMs: num(env.PD_PING_INTERVAL_MS, 3000),
    pingMaxRetries: num(env.PD_PING_MAX_RETRIES, 2),
    allowSeedOption: env.PD_ALLOW_SEED === "1",
    ...(env.PD_CONTENT_DIR ? { contentDir: env.PD_CONTENT_DIR } : {}),
    auth: {
      publicUrl: (env.PD_PUBLIC_URL ?? "http://localhost:5173").replace(/\/+$/, ""),
      apiPrefix: (env.PD_API_PREFIX ?? "/api").replace(/\/+$/, ""),
      sessionSecret: secret,
      sessionTtlH: num(env.PD_SESSION_TTL_H, 168),
      gameTokenTtlS: num(env.PD_GAME_TOKEN_TTL_S, 300),
      google: creds(env.PD_GOOGLE_CLIENT_ID, env.PD_GOOGLE_CLIENT_SECRET),
      discord: creds(env.PD_DISCORD_CLIENT_ID, env.PD_DISCORD_CLIENT_SECRET),
      fake,
      production,
    },
    prepTimeoutsMs,
    chatMax: num(env.PD_CHAT_MAX, 5),
    chatWindowMs: num(env.PD_CHAT_WINDOW_S, 10) * 1000,
    aiDelayMs: num(env.PD_AI_DELAY_MS, 600),
  };
}
