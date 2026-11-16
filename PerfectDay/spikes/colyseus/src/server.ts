// T2.0 (ESP-005): arranque del servidor Colyseus del spike. Uso: pnpm server (PORT=2568)
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { MatchRoom } from "./MatchRoom";
import { now } from "./shared";

const port = Number(process.env.PORT ?? 2568);
const t0 = performance.now();
const server = new Server({ transport: new WebSocketTransport(), greet: false });
server.define("match", MatchRoom);
await server.listen(port);
console.log(
  `[${now()}] colyseus escuchando en :${port} en ${(performance.now() - t0).toFixed(0)} ms; RSS ${(process.memoryUsage().rss / 1048576).toFixed(1)} MB`,
);
setInterval(() => {
  console.log(`[${now()}] RSS ${(process.memoryUsage().rss / 1048576).toFixed(1)} MB`);
}, 5000).unref();
