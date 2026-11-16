// T2.2 (DEC-029): Fastify (HTTP: /health, en F3 cuentas y catálogo) + Colyseus (salas) en el MISMO proceso y puerto.
// Fastify es dueño del http.Server; el transporte WebSocket de Colyseus se engancha a su evento `upgrade` y las
// rutas HTTP de matchmaking (/matchmake/*) se despachan a Colyseus antes de llegar a Fastify.
import type { IncomingMessage, ServerResponse } from "node:http";
import { Server, createNodeMatchmakingMiddleware } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app";
import type { ServerConfig } from "./config";
import { loadContent, type LoadedContent } from "./content";
import { createMatchRoom } from "./match/MatchRoom";
import type { MatchSession } from "./match/MatchSession";
import { RecordStore } from "./match/record";

export const MATCH_ROOM = "match";

export interface GameServer {
  readonly app: FastifyInstance;
  readonly colyseus: Server;
  readonly content: LoadedContent;
  readonly store: RecordStore;
  /** Partidas vivas por matchId. */
  readonly sessions: Map<string, MatchSession>;
  /** Puerto real tras listen() (útil con port 0 en tests). */
  port(): number;
  listen(): Promise<void>;
  close(): Promise<void>;
}

type Listener = (req: IncomingMessage, res: ServerResponse) => void;

export async function createGameServer(
  config: ServerConfig,
  log: (line: string) => void = (l) => console.log(`[${new Date().toISOString()}] ${l}`),
): Promise<GameServer> {
  const content = loadContent(config.contentDir);
  const store = new RecordStore(config.matchLogDir);
  const sessions = new Map<string, MatchSession>();
  const app = buildApp();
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
    MATCH_ROOM,
    createMatchRoom({
      content,
      store,
      reconnectWindowS: config.reconnectWindowS,
      snapshotEvery: config.snapshotEvery,
      allowSeedOption: config.allowSeedOption,
      sessions,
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

  const port = () => {
    const a = httpServer.address();
    return typeof a === "object" && a ? a.port : config.port;
  };
  return {
    app,
    colyseus,
    content,
    store,
    sessions,
    port,
    async listen() {
      await app.listen({ port: config.port, host: config.host });
      log(
        `perfectday-server escuchando en ${config.host}:${port()} (HTTP + Colyseus; registros en ${config.matchLogDir})`,
      );
    },
    async close() {
      await colyseus.gracefullyShutdown(false);
      await store.flush();
      if (httpServer.listening) await app.close();
    },
  };
}
