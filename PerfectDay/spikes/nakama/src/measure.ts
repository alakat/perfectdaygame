// T2.0 (ESP-005): mide latencia de creación de partidas autoritativas y memoria del contenedor Nakama.
// Uso: pnpm exec tsx src/measure.ts [n]
import { execFileSync } from "node:child_process";
import { Client } from "@heroiclabs/nakama-js";

const n = Number(process.argv[2] ?? 10);
const mem = () =>
  execFileSync("docker", ["stats", "--no-stream", "--format", "{{.MemUsage}}", "nakama-nakama-1"])
    .toString()
    .trim();
const client = new Client("defaultkey", "127.0.0.1", "7350", false);
const session = await client.authenticateCustom(`pd-spike-measure-${Date.now()}`, true);
console.log(`memoria inicial: ${mem()}`);
const times: number[] = [];
for (let k = 0; k < n; k++) {
  const t0 = performance.now();
  await client.rpc(session, "create_match", { seed: k + 1 });
  times.push(performance.now() - t0);
}
const avg = times.reduce((a, b) => a + b, 0) / times.length;
console.log(
  `create_match x${n}: media ${avg.toFixed(0)} ms, máx ${Math.max(...times).toFixed(0)} ms`,
);
console.log(`memoria tras ${n} partidas vacías: ${mem()}`);
