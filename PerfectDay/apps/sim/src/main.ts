// Simulador headless IA contra IA (H1, HU-030). Uso: pnpm --filter @perfectday/sim start [partidas] [semillaInicial]
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, loadTiledMap, withRuleset } from "@perfectday/content";
import { mirrorArmies, simulate } from "@perfectday/ai";
import { RULES_CORE_VERSION } from "@perfectday/rules-core";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");
const n = Number(process.argv[2] ?? 100);
const from = Number(process.argv[3] ?? 1);

const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) {
  console.error("catálogo inválido", loaded.errors);
  process.exit(1);
}
const catalog = withRuleset(loaded.catalog); // DEC-096: conjunto de reglas activo (o PD_REGLAS)
const map = loadTiledMap(
  JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
  catalog,
);
const armies = mirrorArmies(map, [
  "unit.soldier",
  "unit.archer",
  "unit.lancer",
  "unit.goliath",
  "unit.healer",
]);

const results = Array.from({ length: n }, (_, k) => simulate(catalog, map, armies, from + k));
const rows = results.map((r) => ({
  seed: r.seed,
  status: r.status,
  winner: r.winner,
  reason: r.reason,
  events: r.eventCount,
  ut: r.finalTime,
  hash: r.logHash,
}));
const out = join(PROJECT, "tests/results/sim.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(
  out,
  JSON.stringify({ rulesCore: RULES_CORE_VERSION, catalog: catalog.version, rows }, null, 2),
);

const stuck = rows.filter((r) => r.status !== "TERMINADA");
const wins = {
  A: rows.filter((r) => r.winner === "A").length,
  B: rows.filter((r) => r.winner === "B").length,
};
console.log(
  `sim: ${n} partidas (semillas ${from}..${from + n - 1}) · victorias A ${wins.A} / B ${wins.B} · atascadas ${stuck.length} · resultados en tests/results/sim.json`,
);
for (const r of stuck) console.log(`  ATASCADA semilla ${r.seed}: ${r.reason}`);
process.exit(stuck.length > 0 ? 1 : 0);
