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
  DUELO_DIFERENCIA_MIN,
  POLITICAS,
  construirInforme,
  createRun,
  dueloDeLuz,
  informeMarkdown,
  lucesDe,
  parseSimArgs,
  resumirSenda,
  runSenda,
  tablaFinalMarkdown,
  type DueloResumido,
  type ResumenSenda,
  type RunState,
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

/** ¿Entra la compañía inicial en el duelo de luz (R2)? Diferencia de valor de luz de DUELO_DIFERENCIA_MIN o más. */
function entraEnDuelo(companyId: string): boolean {
  const r = createRun(ctx, { seed: 1, companyId });
  const luces = r.ok ? lucesDe(ctx, r.run) : null;
  return luces !== null && luces.diferencia >= DUELO_DIFERENCIA_MIN;
}

/**
 * Duelo de luz en la primera batalla de cada acto: rejuega la batalla con la luz propia y la contraria de la compañía
 * en ese momento. Solo observa: la senda sigue con su luz real.
 */
function observadorDeDuelo(duelos: DueloResumido[]): (run: RunState) => void {
  const actos = new Set<number>();
  return (run) => {
    const p = run.pendiente;
    const acto = p?.fase === "batalla" ? run.paradas[p.paradaId]?.acto : undefined;
    if (acto === undefined || actos.has(acto)) return;
    actos.add(acto);
    const luces = lucesDe(ctx, run);
    if (!luces) return;
    const [propia, contraria] = dueloDeLuz(ctx, run, [luces.propia, luces.contraria]);
    if (propia && contraria) duelos.push({ acto, propia, contraria });
  };
}

const t0 = Date.now();
const resumenes: ResumenSenda[] = [];
for (const politica of politicas) {
  const jugar = POLITICAS[politica];
  if (!jugar) continue;
  for (const companyId of companias) {
    const t = Date.now();
    const duelo = args.ronda >= 2 && politica === "cauto" && entraEnDuelo(companyId);
    for (let k = 0; k < args.sendas; k++) {
      const seed = args.semillaInicial + k;
      const duelos: DueloResumido[] = [];
      const res = runSenda(ctx, {
        seed,
        companyId,
        politica: jugar,
        ...(duelo ? { onBatalla: observadorDeDuelo(duelos) } : {}),
      });
      resumenes.push(resumirSenda(ctx, { politica, companyId, seed }, res, duelos));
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
