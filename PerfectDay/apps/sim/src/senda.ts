// Simulador de La Senda (ESP-009 §6, BRIEF-S §5, DEC-038): juega sendas enteras con los jugadores automáticos y
// escribe el informe de balance. Uso:
//   pnpm --filter @perfectday/sim senda [sendas=1000] [semillaInicial=1] [politica=todas] [ronda=1] [fecha=hoy]
// Escribe tests/results/senda-balance/<fecha>-r<ronda>.json y .md y muestra la tabla final por consola.
// Es una herramienta: puede leer el reloj del sistema para fechar el informe (packages/senda no lo hace nunca).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, loadTiledMap, parseSendaConfig } from "@perfectday/content";
import {
  POLITICAS,
  construirInforme,
  informeMarkdown,
  parseSimArgs,
  resumirSenda,
  runSenda,
  tablaFinalMarkdown,
  type ResumenSenda,
  type SendaCtx,
} from "@perfectday/senda";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");

const parsed = parseSimArgs(process.argv.slice(2));
if (!parsed.ok) {
  console.error(`Argumento no válido: ${parsed.message}`);
  process.exit(1);
}
const args = parsed.args;
const fecha = args.fecha ?? new Date().toISOString().slice(0, 10);

const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) {
  console.error("catálogo inválido", loaded.errors);
  process.exit(1);
}
const catalog = loaded.catalog;
const maps = readdirSync(join(DATA, "maps"))
  .filter((f) => f.endsWith(".tmj"))
  .sort()
  .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), catalog));
const cfg = parseSendaConfig(JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")));
if (!cfg.ok) {
  console.error("senda.json inválido", cfg.errors);
  process.exit(1);
}
const ctx: SendaCtx = { catalog, maps, config: cfg.config };

const politicas = args.politica === "todas" ? Object.keys(POLITICAS) : [args.politica];
// Compañías iniciales: las que no exigen desbloqueo.
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);

const t0 = Date.now();
const resumenes: ResumenSenda[] = [];
for (const politica of politicas) {
  const jugar = POLITICAS[politica];
  if (!jugar) continue;
  for (const companyId of companias) {
    const t = Date.now();
    for (let k = 0; k < args.sendas; k++) {
      const seed = args.semillaInicial + k;
      const res = runSenda(ctx, { seed, companyId, politica: jugar });
      resumenes.push(resumirSenda(ctx, { politica, companyId, seed }, res));
    }
    console.error(`${politica} · ${companyId}: ${args.sendas} sendas en ${Date.now() - t} ms`);
  }
}

const informe = construirInforme(resumenes, { ronda: args.ronda, fecha, config: ctx.config });
const base = join(PROJECT, "tests/results/senda-balance", `${fecha}-r${args.ronda}`);
mkdirSync(dirname(base), { recursive: true });
writeFileSync(
  `${base}.json`,
  `${JSON.stringify(
    {
      generadoEn: new Date().toISOString(),
      argumentos: { ...args, fecha },
      sendasPorGrupo: args.sendas,
      semillas: [args.semillaInicial, args.semillaInicial + args.sendas - 1],
      ...informe,
      elapsedMs: Date.now() - t0,
    },
    null,
    2,
  )}\n`,
);
writeFileSync(`${base}.md`, informeMarkdown(informe));
console.log(tablaFinalMarkdown(informe));
console.log(`→ ${base}.json y .md (${Date.now() - t0} ms)`);
