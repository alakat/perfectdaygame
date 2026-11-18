// T2.2 (DEC-029): Fastify (HTTP: /health y, desde F3, cuentas) + Colyseus (salas) en el MISMO proceso y puerto.
// Fastify es dueño del http.Server; el transporte WebSocket de Colyseus se engancha a su evento `upgrade` y las
// rutas HTTP de matchmaking (/matchmake/*) se despachan a Colyseus antes de llegar a Fastify.
// F3: SQLite (DEC-017 cuentas; registros de partida), sala "lobby" única y sala "match" con preparación.
import { randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Server, createNodeMatchmakingMiddleware, matchMaker } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app";
import { Accounts } from "./auth/accounts";
import { realProviders, type OAuthProvider } from "./auth/providers";
import { GameTokens } from "./auth/tokens";
import type { ServerConfig } from "./config";
import { loadContent, type LoadedContent } from "./content";
import { openDatabase, type Database } from "./db/db";
import { LobbyHub } from "./lobby/hub";
import { LOBBY_ROOM, createLobbyRoom } from "./lobby/LobbyRoom";
import type { BotFactory, RoomBot } from "./match/AiBot";
import { createMatchRoom } from "./match/MatchRoom";
import type { MatchSession } from "./match/MatchSession";
import type { PrepSession } from "./match/PrepSession";
import { RecordStore } from "./match/record";
import { RankingService } from "./ranking/RankingService";
import { CatalogService } from "./units/CatalogService";
import { UsageService } from "./units/UsageService";

export const MATCH_ROOM = "match";
export { LOBBY_ROOM };

export interface GameServer {
  readonly app: FastifyInstance;
  readonly colyseus: Server;
  readonly content: LoadedContent;
  /** F4 (DEC-036): catálogo vigente, unidades publicadas e instantáneas de catálogo. */
  readonly catalogs: CatalogService;
  /** Ola 1 (DEC-046): clasificación Elo. */
  readonly ranking: RankingService;
  /** Ola 1 (DEC-047): usos de unidades publicadas en partidas en línea. */
  readonly usage: UsageService;
  readonly database: Database;
  readonly accounts: Accounts;
  readonly tokens: GameTokens;
  readonly store: RecordStore;
  readonly hub: LobbyHub;
  /** Partidas vivas por matchId. */
  readonly sessions: Map<string, MatchSession>;
  /** Preparaciones vivas por matchId (= código de sala). */
  readonly preps: Map<string, PrepSession>;
  readonly bots: Map<string, RoomBot>;
  /** Puerto real tras listen() (útil con port 0 en tests). */
  port(): number;
  listen(): Promise<void>;
  close(): Promise<void>;
}

export interface GameServerExtras {
  /** Proveedores OAuth (por defecto los reales configurados por entorno; los tests inyectan uno de prueba). */
  readonly providers?: readonly OAuthProvider[];
  /** Fábrica del bot de IA (tests: bot mudo o tramposo). */
  readonly createBot?: BotFactory;
}

type Listener = (req: IncomingMessage, res: ServerResponse) => void;

export async function createGameServer(
  config: ServerConfig,
  log: (line: string) => void = (l) => console.log(`[${new Date().toISOString()}] ${l}`),
  extras: GameServerExtras = {},
): Promise<GameServer> {
  const content = loadContent(config.contentDir);
  for (const s of content.skippedMaps) log(`AVISO: mapa ${s.file} descartado: ${s.reason}`);
  log(`mapas disponibles: ${[...content.maps.keys()].join(", ")}`);
  const database = openDatabase(config.dbFile);
  // Secreto efímero solo fuera de producción (configFromEnv ya exige PD_SESSION_SECRET en producción).
  let sessionSecret = config.auth.sessionSecret;
  if (!sessionSecret) {
    sessionSecret = randomBytes(32).toString("base64url");
    log("AVISO: sin PD_SESSION_SECRET; secreto efímero (las sesiones no sobreviven a un reinicio)");
  }
  if (config.auth.fake)
    log("AVISO: proveedor de identidad FALSO activo (PD_AUTH_FAKE=1). Nunca en producción.");
  const auth = { ...config.auth, sessionSecret };
  const accounts = new Accounts(database.db, auth.sessionTtlH * 3600_000);
  await accounts.purgeExpired();
  const tokens = new GameTokens(sessionSecret, auth.gameTokenTtlS * 1000);
  const providers = extras.providers ?? realProviders(auth);
  log(
    `proveedores OAuth: ${[...providers.map((p) => p.name), ...(auth.fake ? ["fake"] : [])].join(", ") || "ninguno"}`,
  );
  const store = new RecordStore(database.db);
  // DEC-036: catálogo vigente = base + unidades publicadas (recalculado al publicar, sin reiniciar).
  const catalogs = new CatalogService(
    database.raw,
    { catalog: content.catalog, hash: content.catalogHash },
    log,
  );
  log(`catálogo vigente ${catalogs.vigente().hash.slice(0, 20)}…`);
  const hub = new LobbyHub();
  const sessions = new Map<string, MatchSession>();
  const preps = new Map<string, PrepSession>();
  const bots = new Map<string, RoomBot>();
  const ranking = new RankingService(database.raw, log); // DEC-046
  const usage = new UsageService(database.raw, catalogs); // DEC-047
  const app = buildApp(
    { config: auth, accounts, tokens, providers, log, ratingOf: (id) => ranking.ratingOf(id) },
    { catalogs, usage, log },
    ranking,
  );
  await app.ready();
  const httpServer = app.server;
  const fastifyListeners = httpServer.listeners("request") as Listener[];

  // DEC-029: @colyseus/core + @colyseus/ws-transport (sin el metapaquete `colyseus`).
  const transport = new WebSocketTransport({
    server: httpServer,
    pingInterval: config.pingIntervalMs, // HU-023: heartbeat → onDrop si el socket muere en silencio
    pingMaxRetries: config.pingMaxRetries,
  });
  const colyseus = new Server({ transport, greet: false, gracefullyShutdown: false });
  colyseus.define(
    LOBBY_ROOM,
    createLobbyRoom({
      hub,
      tokens,
      chatMax: config.chatMax,
      chatWindowMs: config.chatWindowMs,
      log,
    }),
  );
  colyseus.define(
    MATCH_ROOM,
    createMatchRoom({
      content,
      catalogs,
      ranking,
      usage,
      store,
      tokens,
      hub,
      reconnectWindowS: config.reconnectWindowS,
      snapshotEvery: config.snapshotEvery,
      allowSeedOption: config.allowSeedOption,
      prepTimeoutsMs: config.prepTimeoutsMs,
      chatMax: config.chatMax,
      chatWindowMs: config.chatWindowMs,
      aiDelayMs: config.aiDelayMs,
      ...(extras.createBot ? { createBot: extras.createBot } : {}),
      sessions,
      preps,
      bots,
      log,
    }),
  );
  // serverless() prepara el matchmaker y el transporte sin abrir puerto, pero deja un oyente HTTP propio
  // que responde a TODAS las rutas. Se sustituye por un despachador: /matchmake/* → Colyseus; resto → Fastify.
  await colyseus.serverless();
  httpServer.removeAllListeners("request");
  const matchmaking = createNodeMatchmakingMiddleware();
  httpServer.on("request", (req: IncomingMessage, res: ServerResponse) => {
    void matchmaking(req, res, () => {
      for (const l of fastifyListeners) l.call(httpServer, req, res);
    });
  });
  // Sala de lobby única: se crea al arrancar; los clientes entran con joinOrCreate("lobby", {token}).
  await matchMaker.createRoom(LOBBY_ROOM, {});

  const port = () => {
    const a = httpServer.address();
    return typeof a === "object" && a ? a.port : config.port;
  };
  return {
    app,
    colyseus,
    content,
    catalogs,
    ranking,
    usage,
    database,
    accounts,
    tokens,
    store,
    hub,
    sessions,
    preps,
    bots,
    port,
    async listen() {
      await app.listen({ port: config.port, host: config.host });
      log(
        `perfectday-server escuchando en ${config.host}:${port()} (HTTP + Colyseus; SQLite ${config.dbFile})`,
      );
    },
    async close() {
      await colyseus.gracefullyShutdown(false);
      await store.flush();
      if (httpServer.listening) await app.close();
      database.close();
    },
  };
}
