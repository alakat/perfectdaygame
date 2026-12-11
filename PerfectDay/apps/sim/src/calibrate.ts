// Calibración del point-buy (ESP-006 T4.2, DEC-038, TC-136).
// Uso: pnpm --filter @perfectday/sim calibrate [semillas=10] [presupuesto=60]
// 1) coste mínimo point-buy de las 8 unidades originales frente a su baseCost (criterio ±15 %);
// 2) duelos asimétricos IA contra IA entre ejércitos monotipo de igual presupuesto, con el coste declarado
//    (baseCost) y con el coste mínimo: si el coste refleja el valor, las tasas de victoria se acercan al 50 %.
// Escribe tests/results/pointbuy-calibration.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  costBreakdown,
  loadCatalog,
  loadTiledMap,
  withRuleset,
  type Catalog,
} from "@perfectday/content";
import { duel } from "@perfectday/ai";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");
const nSeeds = Number(process.argv[2] ?? 10);
const budget = Number(process.argv[3] ?? 60);
const TOLERANCE = 0.15;

const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) {
  console.error("catálogo inválido", loaded.errors);
  process.exit(1);
}
const catalog: Catalog = withRuleset(loaded.catalog); // DEC-096: conjunto de reglas activo (o PD_REGLAS)
const map = loadTiledMap(
  JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
  catalog,
);
const ids = Object.keys(catalog.units).sort();
const seeds = Array.from({ length: nSeeds }, (_, k) => k + 1);

const units = ids.map((id) => {
  const u = catalog.units[id];
  if (!u) throw new Error(id);
  const b = costBreakdown(u, catalog);
  const deviation = (b.total - u.baseCost) / u.baseCost;
  return {
    unitId: id,
    baseCost: u.baseCost,
    minCost: b.total,
    deviationPct: Math.round(deviation * 1000) / 10,
    withinTolerance: Math.abs(deviation) <= TOLERANCE,
    breakdown: b,
  };
});

/** Ejército monotipo: tantas copias como quepan en el presupuesto (al menos 1, como mucho 8). */
const army = (id: string, cost: number) =>
  Array.from({ length: Math.min(8, Math.max(1, Math.round(budget / cost))) }, () => id);

function matrix(costOf: (id: string) => number) {
  const rows: { a: string; b: string; nA: number; nB: number; winRateA: number }[] = [];
  const score = new Map<string, number[]>(ids.map((id) => [id, []]));
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i] as string;
      const b = ids[j] as string;
      const armyA = army(a, costOf(a));
      const armyB = army(b, costOf(b));
      const r = duel(catalog, map, armyA, armyB, seeds, { maxEvents: 4000 });
      rows.push({ a, b, nA: armyA.length, nB: armyB.length, winRateA: r.winRateA });
      score.get(a)?.push(r.winRateA);
      score.get(b)?.push(r.winRateB);
    }
  }
  const perUnit = ids.map((id) => {
    const s = score.get(id) ?? [];
    return {
      unitId: id,
      avgWinRate: Math.round((s.reduce((x, y) => x + y, 0) / s.length) * 1000) / 1000,
    };
  });
  // Dispersión: desviación media respecto del 50 % (0 = coste perfectamente equilibrado).
  const spread =
    Math.round(
      (perUnit.reduce((acc, p) => acc + Math.abs(p.avgWinRate - 0.5), 0) / perUnit.length) * 1000,
    ) / 1000;
  return { rows, perUnit, spread };
}

const t0 = Date.now();
const byBaseCost = matrix((id) => catalog.units[id]?.baseCost ?? 1);
const byMinCost = matrix((id) => units.find((u) => u.unitId === id)?.minCost ?? 1);
const out = {
  generatedAt: new Date().toISOString(),
  catalogVersion: catalog.version,
  catalogHash: loaded.hash,
  pointBuy: catalog.rules.pointBuy,
  tolerancePct: TOLERANCE * 100,
  units: units.map(({ breakdown, ...u }) => ({ ...u, breakdown })),
  allWithinTolerance: units.every((u) => u.withinTolerance),
  duels: {
    map: map.id,
    budget,
    seedsPerPair: nSeeds,
    gamesPerPair: nSeeds * 2,
    byBaseCost,
    byMinCost,
  },
  elapsedMs: Date.now() - t0,
};
const file = join(PROJECT, "tests/results/pointbuy-calibration.json");
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);

console.log("unidad            base  mín   desv.");
for (const u of units)
  console.log(
    `${u.unitId.padEnd(17)} ${String(u.baseCost).padStart(4)} ${String(u.minCost).padStart(4)} ${`${u.deviationPct}%`.padStart(7)}${u.withinTolerance ? "" : "  FUERA DE ±15 %"}`,
  );
console.log(
  `duelos (${nSeeds * 2} partidas por pareja, presupuesto ${budget}): dispersión con baseCost ${byBaseCost.spread}, con mínimo ${byMinCost.spread}`,
);
for (const p of byBaseCost.perUnit)
  console.log(
    `  ${p.unitId.padEnd(17)} victorias medias ${p.avgWinRate} (baseCost) · ${byMinCost.perUnit.find((q) => q.unitId === p.unitId)?.avgWinRate} (mínimo)`,
  );
console.log(`→ tests/results/pointbuy-calibration.json (${out.elapsedMs} ms)`);
process.exit(out.allWithinTolerance ? 0 : 1);
