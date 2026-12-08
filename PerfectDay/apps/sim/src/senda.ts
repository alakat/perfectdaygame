// Simulador de La Senda (ESP-009 §6, BRIEF-S §4, ESP-012 §9, DEC-038): juega sendas enteras con los jugadores
// automáticos y escribe el informe de balance. Uso:
//   pnpm --filter @perfectday/sim senda [sendas=1000] [semillaInicial=1] [politica=todas] [ronda=1] [fecha=hoy]
//     [--modo=permanente|clasico|ambos] [--set ruta=valor]… [--hilos=N]
// Escribe tests/results/senda-balance/<fecha>-v2-r<ronda>-<modo>.json y .md (uno por modo; por defecto los dos) y
// muestra la tabla final por consola. Los `--set` sobrescriben en memoria números de senda.json antes de validarlo.
// En R1 y R2 juega las compañías iniciales en la ascensión 0. En R3 (BRIEF-S §6, S3-02), las seis compañías (con todos
// los desbloqueos) en la ascensión 0, las iniciales con `sendas` y las desbloqueables con min(sendas, 300) (no entran en
// los indicadores), y «cauto» con las compañías iniciales en cada ascensión de `ascensiones` (de la 1 a la 7) con
// min(sendas, 300): es lo que mide el indicador 33.
// En R2 y R3, «cauto» juega además el duelo de luz en élites y jefes (DEC-071).
// Reparte los grupos (política, compañía, ascensión y modo) entre hilos (`--hilos`, por defecto los núcleos menos
// uno); el informe no depende del reparto: es idéntico byte a byte con cualquier número de hilos.
// Es una herramienta: puede leer el reloj del sistema para fechar el informe (packages/senda no lo hace nunca).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import {
  applySendaRuleset,
  loadCatalog,
  loadTiledMap,
  parseSendaConfig,
  withRuleset,
} from "@perfectday/content";
import {
  DUELO_DIFERENCIA_MIN,
  POLITICAS,
  aplicarSets,
  construirInforme,
  createRun,
  dueloDeLuz,
  hayDuelo,
  informeMarkdown,
  lucesDe,
  lucesDelDuelo,
  parseSimArgs,
  resumirSenda,
  runSenda,
  tablaFinalMarkdown,
  type AjusteSim,
  type DueloResumido,
  type Luz,
  type ResumenSenda,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");
/**
 * Sendas máximas por grupo en R3 en las ascensiones que no son la 0 (S3-02; ESP-012 §9: 300 por ascensión) y en las
 * compañías desbloqueables, que no entran en los indicadores.
 */
const SENDAS_ASCENSION_MAX = 300;

/** Un grupo de sendas: misma política, compañía y ascensión, semillas consecutivas. */
interface Tarea {
  readonly politica: string;
  readonly companyId: string;
  readonly ascension: number;
  readonly semillaInicial: number;
  readonly sendas: number;
  readonly desbloqueos: readonly string[];
  /** Modo de las sendas del grupo (DEC-080). */
  readonly muertePermanente: boolean;
  /** ¿Se juega el duelo de luz (R2) en las sendas que entren en él? */
  readonly duelo: boolean;
}

/** Contexto con senda.json y los `--set` aplicados sobre una copia (antes de validar con parseSendaConfig). */
function cargarCtx(sets: readonly AjusteSim[]): SendaCtx {
  const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!loaded.ok) throw new Error(`catálogo inválido: ${JSON.stringify(loaded.errors)}`);
  // DEC-096: conjunto de reglas activo (`reglas.json › activo`, o PD_REGLAS=v1|v2 para medir uno concreto).
  const catalog = withRuleset(loaded.catalog);
  const maps = readdirSync(join(DATA, "maps"))
    .filter((f) => f.endsWith(".tmj"))
    .sort()
    .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), catalog));
  // Primero los ajustes del conjunto de reglas y después los `--set`, que así pueden sobrescribirlos al calibrar.
  const resuelta = applySendaRuleset(
    JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")),
    catalog.rules.reglas,
  );
  if (!resuelta.ok) throw new Error(resuelta.errors.join("; "));
  const ajustada = aplicarSets(resuelta.config, sets);
  if (!ajustada.ok) throw new Error(ajustada.message);
  const cfg = parseSendaConfig(ajustada.config, catalog.rules.reglas);
  if (!cfg.ok) throw new Error(`senda.json inválido con los --set: ${JSON.stringify(cfg.errors)}`);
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
    muertePermanente: t.muertePermanente,
  });
  const luces = r.ok ? lucesDe(ctx, r.run) : null;
  return luces !== null && luces.diferencia >= DUELO_DIFERENCIA_MIN;
}

/**
 * Duelo de luz en élites y jefes (R2, BRIEF-S §5, S2-03; DEC-071): rejuega el primer asalto de día y de noche y, si la
 * luz propia de la compañía en ese momento (con sus enseñanzas de luz) es el crepúsculo, también en el crepúsculo.
 * Solo observa: la senda sigue con su luz real.
 */
function observadorDeDuelo(ctx: SendaCtx, duelos: DueloResumido[]): (run: RunState) => void {
  const ultimo = ctx.config.actos.length;
  return (run) => {
    const p = run.pendiente;
    if (!hayDuelo(run) || p?.fase !== "batalla") return;
    const acto = run.paradas[p.paradaId]?.acto ?? 1;
    const luces = lucesDe(ctx, run);
    if (!luces) return;
    const porLuz: Partial<Record<Luz, boolean>> = {};
    for (const d of dueloDeLuz(ctx, run, lucesDelDuelo(luces.propia))) porLuz[d.luz] = d.ganada;
    const tipo = p.tipo === "jefe" && acto === ultimo ? "jefeFinal" : p.tipo;
    duelos.push({ acto, tipo, propia: luces.propia, porLuz });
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
      muertePermanente: t.muertePermanente,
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
  // Hilo de trabajo: juega las tareas que le manda el principal, de una en una, con los mismos `--set`.
  const ctx = cargarCtx((workerData as { readonly sets: readonly AjusteSim[] }).sets);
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
  let ctx: SendaCtx;
  try {
    ctx = cargarCtx(args.sets);
  } catch (e) {
    console.error(`Argumento no válido: ${(e as Error).message}`);
    process.exit(1);
  }
  const politicas = args.politica === "todas" ? Object.keys(POLITICAS) : [args.politica];
  const modos: readonly ("permanente" | "clasico")[] =
    args.modo === "ambos" ? ["permanente", "clasico"] : [args.modo];
  const r3 = args.ronda >= 3;
  // R1 y R2: compañías iniciales (sin desbloqueo). R3: las seis, con todos los desbloqueos.
  const companias = ctx.config.companias
    .filter((c) => r3 || c.desbloqueo === undefined)
    .map((c) => c.id);
  const desbloqueos = r3 ? ctx.config.desbloqueos.map((d) => d.id) : [];
  const ascensiones = r3
    ? [0, ...ctx.config.ascensiones.map((a) => a.nivel).sort((a, b) => a - b)]
    : [0];
  const iniciales = new Set(
    ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id),
  );
  const tareas: Tarea[] = [];
  for (const modo of modos) {
    for (const ascension of ascensiones) {
      for (const politica of politicas) {
        // Fuera de la ascensión 0, solo «cauto» con las compañías iniciales (indicador 33).
        if (ascension > 0 && politica !== "cauto") continue;
        for (const companyId of companias) {
          if (ascension > 0 && !iniciales.has(companyId)) continue;
          tareas.push({
            politica,
            companyId,
            ascension,
            semillaInicial: args.semillaInicial,
            sendas:
              ascension === 0 && iniciales.has(companyId)
                ? args.sendas
                : Math.min(args.sendas, SENDAS_ASCENSION_MAX),
            desbloqueos,
            muertePermanente: modo === "permanente",
            // El duelo de luz se juega con «cauto» y en la ascensión 0, donde se mide su indicador.
            duelo: args.ronda >= 2 && politica === "cauto" && ascension === 0,
          });
        }
      }
    }
  }

  const t0 = Date.now();
  const porTarea: ResumenSenda[][] = Array.from({ length: tareas.length }, () => []);
  const hilos = Math.max(1, Math.min(args.hilos ?? availableParallelism() - 1, tareas.length));
  let siguiente = 0;
  await Promise.all(
    Array.from(
      { length: hilos },
      () =>
        new Promise<void>((ok, ko) => {
          const w = new Worker(fileURLToPath(import.meta.url), {
            workerData: { sets: args.sets },
          });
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
                `${t.muertePermanente ? "permanente" : "clasico"} · ${t.politica} · ${t.companyId} · ascensión ${t.ascension}: ${t.sendas} sendas en ${m.ms} ms`,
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

  // Un informe por modo. Nada en los ficheros depende del reparto entre hilos ni del reloj del sistema (salvo la
  // fecha por defecto): el informe es el mismo byte a byte con cualquier `--hilos`.
  for (const modo of modos) {
    const resumenes = tareas.flatMap((t, i) =>
      t.muertePermanente === (modo === "permanente") ? (porTarea[i] ?? []) : [],
    );
    const informe = construirInforme(resumenes, {
      ronda: args.ronda,
      fecha,
      config: ctx.config,
      modo,
    });
    const base = join(PROJECT, "tests/results/senda-balance", `${fecha}-v2-r${args.ronda}-${modo}`);
    mkdirSync(dirname(base), { recursive: true });
    writeFileSync(
      `${base}.json`,
      `${JSON.stringify(
        {
          // Sin `hilos`: el informe no depende del reparto.
          argumentos: {
            sendas: args.sendas,
            semillaInicial: args.semillaInicial,
            politica: args.politica,
            ronda: args.ronda,
            fecha,
            modo,
            sets: args.sets,
          },
          sendasPorGrupo: args.sendas,
          semillas: [args.semillaInicial, args.semillaInicial + args.sendas - 1],
          ascensiones,
          ...informe,
        },
        null,
        2,
      )}\n`,
    );
    writeFileSync(`${base}.md`, informeMarkdown(informe));
    console.log(`\n## ${modo}\n`);
    console.log(tablaFinalMarkdown(informe));
    console.log(`→ ${base}.json y .md`);
  }
  console.log(`(${Date.now() - t0} ms, ${hilos} hilos)`);
}
