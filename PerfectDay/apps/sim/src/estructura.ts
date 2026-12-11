// Ola 7 (DEC-123): estructura de la senda que sale del generador, sin jugar batallas. Por acto y por camino al azar
// (uniforme en cada bifurcación): paradas, combates, encrucijadas, mercados y campamentos. Uso:
//   pnpm --filter @perfectday/sim estructura [semillas=500] [--set ruta=valor]…
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { applySendaRuleset, loadCatalog, parseSendaConfig, withRuleset } from "@perfectday/content";
import { aplicarSets, createRun, parseSimArgs, type SendaCtx } from "@perfectday/senda";

const DATA = join(
  resolve(dirname(fileURLToPath(import.meta.url)), "../../.."),
  "packages/content/data",
);
const argv = process.argv.slice(2);
const semillas = Number(argv.find((a) => /^\d+$/.test(a)) ?? 500);
const args = parseSimArgs([
  "1",
  "1",
  "todas",
  "1",
  "2026-01-01",
  ...argv.filter((a) => !/^\d+$/.test(a)),
]);
if (!args.ok) throw new Error(args.message);
const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) throw new Error("catálogo inválido");
const catalog = withRuleset(loaded.catalog);
// Como el simulador: primero el conjunto de reglas y después los --set.
const resuelta = applySendaRuleset(
  JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")),
  catalog.rules.reglas,
);
if (!resuelta.ok) throw new Error(resuelta.errors.join("; "));
const con = aplicarSets(resuelta.config, args.args.sets);
if (!con.ok) throw new Error(con.message);
const raw = con.config;
const cfg = parseSendaConfig(raw, catalog.rules.reglas);
if (!cfg.ok) throw new Error(cfg.errors.join("; "));
const ctx: SendaCtx = { catalog, maps: [], config: cfg.config };

const tipos = ["batalla", "elite", "encrucijada", "mercado", "campamento"] as const;
const suma: Record<string, number> = {};
let caminos = 0;
let rand = 12345;
const sig = () => (rand = (rand * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let seed = 1; seed <= semillas; seed++) {
  const r = createRun(ctx, { seed, companyId: ctx.config.companias[0]?.id ?? "guardia" });
  if (!r.ok) throw new Error(r.code);
  const ps = Object.values(r.run.paradas);
  for (let a = 1; a <= ctx.config.actos.length; a++) {
    const inicio = ps.filter((p) => p.acto === a && p.etapa === 1);
    let p = inicio[Math.floor(sig() * inicio.length)];
    while (p && p.tipo !== "jefe") {
      suma[p.tipo] = (suma[p.tipo] ?? 0) + 1;
      const s = p.siguientes[Math.floor(sig() * p.siguientes.length)];
      p = s ? r.run.paradas[s.a] : undefined;
    }
    caminos++;
  }
}
const fila = tipos.map((t) => `${t} ${((suma[t] ?? 0) / caminos).toFixed(2)}`);
const total = tipos.reduce((s, t) => s + (suma[t] ?? 0), 0) / caminos;
console.log(
  `por acto y camino (${semillas} semillas): ${fila.join(" · ")} · paradas ${total.toFixed(2)} · encrucijada ${(((suma.encrucijada ?? 0) / caminos / total) * 100).toFixed(1)} % de las paradas`,
);
