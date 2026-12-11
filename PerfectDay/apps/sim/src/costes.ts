// Coste mínimo (point-buy, DEC-038) de las unidades del catálogo de rivales de La Senda con un conjunto de reglas
// (DEC-096). Herramienta de calibración: con D-3 las armas rivales pierden su impacto base rebajado y valen más, así
// que su coste declarado puede quedar por debajo del mínimo. Uso:
//   pnpm --filter @perfectday/sim costes [conjunto=v2] [--json] [--sin-ajustes]
// `--sin-ajustes` ignora `reglas.d3.ajustes` de senda.json salvo los que no tocan `baseCost` (para recalcularlos).
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  applySendaRuleset,
  costBreakdown,
  loadCatalog,
  rulesetById,
  withRuleset,
  type Catalog,
  type Unit,
} from "@perfectday/content";

const DATA = join(
  resolve(dirname(fileURLToPath(import.meta.url)), "../../.."),
  "packages/content/data",
);
const args = process.argv.slice(2);
const conjunto = args.find((a) => !a.startsWith("--")) ?? "v2";

const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) throw new Error(JSON.stringify(loaded.errors));
const reglas = rulesetById(conjunto);
const base = withRuleset(loaded.catalog, reglas);
const raw = JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")) as {
  reglas?: { d3?: { ajustes: { ruta: string; valor: number }[] } };
};
if (args.includes("--sin-ajustes") && raw.reglas?.d3) {
  raw.reglas.d3.ajustes = raw.reglas.d3.ajustes.filter((a) => !a.ruta.endsWith(".baseCost"));
}
const resuelta = applySendaRuleset(raw, base.rules.reglas);
if (!resuelta.ok) throw new Error(resuelta.errors.join("; "));
const rv = (
  resuelta.config as {
    rivales: { catalogo: Pick<Catalog, "units" | "weapons" | "spells" | "supports" | "states"> };
  }
).rivales.catalogo;
const unido: Catalog = {
  ...base,
  units: { ...base.units, ...rv.units },
  weapons: { ...base.weapons, ...rv.weapons },
  spells: { ...base.spells, ...rv.spells },
  supports: { ...base.supports, ...rv.supports },
  states: { ...base.states, ...rv.states },
};
const cat = base.rules.reglas ? withRuleset(unido, base.rules.reglas) : unido;
const filas = Object.values(rv.units).map((u: Unit) => {
  const def = cat.units[u.id] ?? u;
  const min = costBreakdown(def, cat).total;
  return {
    id: u.id,
    declarado: def.baseCost,
    minimo: min,
    falta: Math.max(0, Math.ceil(min - 1e-9) - def.baseCost),
  };
});
if (args.includes("--json")) console.log(JSON.stringify(filas));
else
  for (const f of filas)
    console.log(
      `${f.id}\t${f.declarado}\t${f.minimo.toFixed(2)}\t${f.falta > 0 ? `+${f.falta}` : ""}`,
    );
