// T2.2: humo contra un despliegue real (p. ej. Docker detrás de nginx). Dos clientes IA juegan una partida entera.
// Uso: pnpm --filter @perfectday/server smoke [http://localhost:8080/api] [semilla]
// La semilla solo se acepta si el servidor tiene PD_ALLOW_SEED=1 (DEC-008); sin ella, la elige el servidor.
import { loadContent } from "../src/content";
import { evidence } from "./support/evidence";
import { FakePlayer } from "./support/FakePlayer";

const url = process.argv[2] ?? "http://localhost:8080/api";
const seed = process.argv[3] === undefined ? undefined : Number(process.argv[3]);
const { catalog } = loadContent();
const ana = new FakePlayer("ana", url, catalog);
const bruno = new FakePlayer("bruno", url, catalog);
ana.autoplay = bruno.autoplay = true;
const t0 = performance.now();
await ana.create(seed === undefined ? {} : { seed });
await bruno.joinById(ana.room.roomId);
await ana.waitFor(() => ana.ended !== null, "fin (Ana)", 30_000);
await bruno.waitFor(() => bruno.ended !== null, "fin (Bruno)", 30_000);
const total = (ana.ended?.lastEventSeq ?? -1) + 1;
await ana.waitFor(() => ana.nextIndex >= total, "eventos (Ana)");
await bruno.waitFor(() => bruno.nextIndex >= total, "eventos (Bruno)");
const result = {
  url,
  seed: seed ?? "elegida por el servidor",
  matchId: ana.matchId,
  ms: Math.round(performance.now() - t0),
  eventos: total,
  fin: ana.ended,
  estadosIguales: ana.stateHash() === bruno.stateHash(),
  hash: ana.stateHash(),
};
evidence("T2.2-docker", "humo-remoto.json", result);
evidence("T2.2-docker", "ana.log", ana.trace.join("\n"));
console.log(JSON.stringify(result, null, 2));
await ana.room.leave();
await bruno.room.leave();
process.exit(result.estadosIguales ? 0 : 1);
