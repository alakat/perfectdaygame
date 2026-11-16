// T2.2 / F3: humo contra un despliegue real (p. ej. Docker detrás de nginx). Dos clientes IA entran con el proveedor
// de identidad FALSO (el servidor debe tener PD_AUTH_FAKE=1: override de desarrollo, nunca producción), recorren la
// preparación y juegan una partida entera.
// Uso: pnpm --filter @perfectday/server smoke [http://localhost:8080/api] [semilla]
// La semilla solo se acepta si el servidor tiene PD_ALLOW_SEED=1 (DEC-008); sin ella, la elige el servidor.
import { loadContent } from "../src/content";
import { evidence } from "./support/evidence";
import { FakePlayer } from "./support/FakePlayer";
import { playThroughPrep } from "./support/prep";

const url = process.argv[2] ?? "http://localhost:8080/api";
const seed = process.argv[3] === undefined ? undefined : Number(process.argv[3]);
const content = loadContent();
const tag = Date.now().toString(36).slice(-6);
const ana = await new FakePlayer(`ana_${tag}`, url, content.catalog).login();
const bruno = await new FakePlayer(`bruno_${tag}`, url, content.catalog).login();
ana.autoplay = bruno.autoplay = true;
const t0 = performance.now();
await playThroughPrep(ana, bruno, content.map, seed === undefined ? {} : { seed });
await ana.waitFor(() => ana.ended !== null, "fin (Ana)", 30_000);
await bruno.waitFor(() => bruno.ended !== null, "fin (Bruno)", 30_000);
const total = (ana.ended?.lastEventSeq ?? -1) + 1;
await ana.waitFor(() => ana.nextIndex >= total, "eventos (Ana)");
await bruno.waitFor(() => bruno.nextIndex >= total, "eventos (Bruno)");
const result = {
  url,
  seed: seed ?? "elegida por el servidor",
  matchId: ana.matchId,
  fases: ana.phases,
  ms: Math.round(performance.now() - t0),
  eventos: total,
  fin: ana.ended,
  estadosIguales: ana.stateHash() === bruno.stateHash(),
  hash: ana.stateHash(),
};
evidence("T3-docker", "humo-remoto.json", result);
evidence("T3-docker", "ana.log", ana.trace.join("\n"));
console.log(JSON.stringify(result, null, 2));
await ana.room.leave();
await bruno.room.leave();
process.exit(result.estadosIguales ? 0 : 1);
