// Simulador de La Senda (ESP-009 §6, BRIEF-S §5, DEC-038): juega sendas enteras con los jugadores automáticos y
// escribe el informe de balance. Uso:
//   pnpm --filter @perfectday/sim senda [sendas=1000] [semillaInicial=1] [politica=todas] [ronda=1] [fecha=hoy]
// Escribe tests/results/senda-balance/<fecha>-r<ronda>.json y .md y muestra la tabla final por consola.
// En R1 y R2 juega las compañías iniciales en la ascensión 0. En R3, las seis compañías (con todos los desbloqueos) en
// las ascensiones 0, 1, 3 y 5: `sendas` en la ascensión 0 y min(sendas, 200) en las demás (BRIEF-S §7, R3).
// Reparte los grupos (política, compañía y ascensión) entre hilos; el informe no depende del reparto.
// Es una herramienta: puede leer el reloj del sistema para fechar el informe (packages/senda no lo hace nunca).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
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
/** Ascensiones que mide R3 y sendas máximas por grupo en las que no son la 0 (BRIEF-S §7, R3). */
const ASCENSIONES_R3 = [0, 1, 3, 5] as const;
const SENDAS_ASCENSION_MAX = 200;

/** Un grupo de sendas: misma política, compañía y ascensión, semillas consecutivas. */
interface Tarea {
  readonly politica: string;
  readonly companyId: string;
  readonly ascension: number;
  readonly semillaInicial: number;
  readonly sendas: number;
  readonly desbloqueos: readonly string[];
  /** ¿Se juega el duelo de luz (R2) en las sendas que entren en él? */
  readonly duelo: boolean;
}

function cargarCtx(): SendaCtx {
  const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!loaded.ok) throw new Error(`catálogo inválido: ${JSON.stringify(loaded.errors)}`);
  const catalog = loaded.catalog;
  const maps = readdirSync(join(DATA, "maps"))
    .filter((f) => f.endsWith(".tmj"))
    .sort()
    .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), catalog));
  const cfg = parseSendaConfig(JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")));
  if (!cfg.ok) throw new Error(`senda.json inválido: ${JSON.stringify(cfg.errors)}`);
  return { catalog, maps, config: cfg.config };
}

/**
 * ¿Entra la senda en el duelo de luz? Diferencia de valor de luz de DUELO_DIFERENCIA_MIN o más con su compañía
 * inicial, que en «Los Errantes» cambia con la semilla (ESP-009 §4.6, reglas de C y S en R2, regla 4).
 */
function entraEnDuelo(ctx: SendaCtx, t: Tarea, seed: number): boolean {
  const r = createRun(ctx, {
    seed,
    companyId: t.companyId,
    ascension: t.ascension,
    desbloqueos: t.desbloqueos,
  });
  const luces = r.ok ? lucesDe(ctx, r.run) : null;
  return luces !== null && luces.diferencia >= DUELO_DIFERENCIA_MIN;
}

/**
 * Duelo de luz en la primera batalla de cada acto: rejuega la batalla con la luz propia y la contraria de la compañía
 * en ese momento (con sus enseñanzas de luz). Solo observa: la senda sigue con su luz real.
 */
function observadorDeDuelo(ctx: SendaCtx, duelos: DueloResumido[]): (run: RunState) => void {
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

function jugarTarea(ctx: SendaCtx, t: Tarea): ResumenSenda[] {
  const jugar = POLITICAS[t.politica];
  if (!jugar) return [];
  const out: ResumenSenda[] = [];
  for (let k = 0; k < t.sendas; k++) {
    const seed = t.semillaInicial + k;
    const duelos: DueloResumido[] = [];
    const conDuelo = t.duelo && entraEnDuelo(ctx, t, seed);
    const res = runSenda(ctx, {
      seed,
      companyId: t.companyId,
      politica: jugar,
      ascension: t.ascension,
      desbloqueos: t.desbloqueos,
      ...(conDuelo ? { onBatalla: observadorDeDuelo(ctx, duelos) } : {}),
    });
    out.push(
      resumirSenda(
        ctx,
        { politica: t.politica, companyId: t.companyId, seed, ascension: t.ascension },
        res,
        duelos,
      ),
    );
  }
  return out;
}

if (!isMainThread) {
  // Hilo de trabajo: juega las tareas que le manda el principal, de una en una.
  const ctx = cargarCtx();
  parentPort?.on("message", (m: { readonly i: number; readonly tarea: Tarea } | null) => {
    if (m === null) {
      parentPort?.close();
      return;
    }
    const t0 = Date.now();
    const resumenes = jugarTarea(ctx, m.tarea);
    parentPort?.postMessage({ i: m.i, resumenes, ms: Date.now() - t0 });
  });
} else {
  await principal();
}

async function principal(): Promise<void> {
  const parsed = parseSimArgs(process.argv.slice(2));
  if (!parsed.ok) {
    console.error(`Argumento no válido: ${parsed.message}`);
    process.exit(1);
  }
  const args = parsed.args;
  const fecha = args.fecha ?? new Date().toISOString().slice(0, 10);
  const ctx = cargarCtx();
  const politicas = args.politica === "todas" ? Object.keys(POLITICAS) : [args.politica];
  const r3 = args.ronda >= 3;
  // R1 y R2: compañías iniciales (sin desbloqueo). R3: las seis, con todos los desbloqueos.
  const companias = ctx.config.companias
    .filter((c) => r3 || c.desbloqueo === undefined)
    .map((c) => c.id);
  const desbloqueos = r3 ? ctx.config.desbloqueos.map((d) => d.id) : [];
  const ascensiones = r3 ? ASCENSIONES_R3 : [0];
  const tareas: Tarea[] = [];
  for (const ascension of ascensiones) {
    for (const politica of politicas) {
      for (const companyId of companias) {
        tareas.push({
          politica,
          companyId,
          ascension,
          semillaInicial: args.semillaInicial,
          sendas: ascension === 0 ? args.sendas : Math.min(args.sendas, SENDAS_ASCENSION_MAX),
          desbloqueos,
          // El duelo de luz se juega con «cauto» y en la ascensión 0, donde se mide su indicador.
          duelo: args.ronda >= 2 && politica === "cauto" && ascension === 0,
        });
      }
    }
  }

  const t0 = Date.now();
  const porTarea: ResumenSenda[][] = Array.from({ length: tareas.length }, () => []);
  const hilos = Math.max(1, Math.min(availableParallelism() - 1, tareas.length));
  let siguiente = 0;
  await Promise.all(
    Array.from(
      { length: hilos },
      () =>
        new Promise<void>((ok, ko) => {
          const w = new Worker(fileURLToPath(import.meta.url));
          const pedir = () => {
            const i = siguiente++;
            const tarea = tareas[i];
            w.postMessage(tarea ? { i, tarea } : null);
          };
          w.on("message", (m: { i: number; resumenes: ResumenSenda[]; ms: number }) => {
            porTarea[m.i] = m.resumenes;
            const t = tareas[m.i];
            if (t) {
              console.error(
                `${t.politica} · ${t.companyId} · ascensión ${t.ascension}: ${t.sendas} sendas en ${m.ms} ms`,
              );
            }
            pedir();
          });
          w.on("error", ko);
          w.on("exit", () => ok());
          pedir();
        }),
    ),
  );
  const resumenes = porTarea.flat();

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
        ascensiones,
        hilos,
        ...informe,
        elapsedMs: Date.now() - t0,
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(`${base}.md`, informeMarkdown(informe));
  console.log(tablaFinalMarkdown(informe));
  console.log(`→ ${base}.json y .md (${Date.now() - t0} ms, ${hilos} hilos)`);
}
