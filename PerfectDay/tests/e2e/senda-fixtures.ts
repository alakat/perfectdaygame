// La Senda (DEC-054), carril C: constructor de guardados para los E2E. Los E2E no dependen del resultado de una
// batalla ni de la hora a la que se llegaría jugando (el carril S recalibra senda.json en paralelo): parten de
// createRun, avanzan con applyAction, ajustan una copia del RunState y la inyectan con serializeRun. Las horas
// y los números esperados se leen de la configuración y de las funciones del núcleo, nunca se escriben a mano.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { loadCatalog, loadTiledMap, parseSendaConfig } from "../../packages/content/src/index";
import {
  applyAction,
  battleSetup,
  createRun,
  deadline,
  legalActions,
  playBattle,
  resolveBattle,
  serializeRun,
  type Franja,
  type RunAction,
  type RunState,
  type SendaCtx,
} from "../../packages/senda/src/index";

export const CLAVE_SENDA = "perfectday.senda.run.v1";
/** Opciones de URL para acelerar: sin animaciones y sin pausa de la IA rival. */
export const RAPIDO = "anim=0&ia=0";
export const SEMILLA = 20261119;

const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../packages/content/data");

let cache: SendaCtx | null = null;

/** Contexto con el catálogo, los mapas empaquetados y senda.json, leídos de packages/content/data. */
export function sendaCtx(): SendaCtx {
  if (cache) return cache;
  const cat = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!cat.ok) throw new Error(JSON.stringify(cat.errors));
  const maps = readdirSync(join(DATA, "maps"))
    .filter((f) => f.endsWith(".tmj"))
    .sort()
    .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), cat.catalog));
  const cfg = parseSendaConfig(JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")));
  if (!cfg.ok) throw new Error(cfg.errors.join("; "));
  cache = { catalog: cat.catalog, maps, config: cfg.config };
  return cache;
}

export function nueva(seed = SEMILLA, companyId?: string): RunState {
  const ctx = sendaCtx();
  const r = createRun(ctx, { seed, companyId: companyId ?? ctx.config.companias[0]?.id ?? "" });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

export function aplicar(run: RunState, action: RunAction): RunState {
  const r = applyAction(sendaCtx(), run, action);
  if (!r.ok) throw new Error(`${JSON.stringify(action)} → ${r.code}: ${r.message}`);
  return r.run;
}

/** Marcha a la primera parada elegible (en fase mapa). */
export function marchar(run: RunState): RunState {
  const a = legalActions(sendaCtx(), run).find((x) => x.type === "elegirParada");
  if (!a) throw new Error("sin parada elegible");
  return aplicar(run, a);
}

/** Despliega a toda la compañía que quepa, en orden de key. */
export function desplegarTodas(run: RunState): RunState {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  return aplicar(run, {
    type: "desplegar",
    unidades: run.compania.slice(0, p.maximo).map((u) => u.key),
  });
}

/** Minuto del día en que empieza una franja, según la configuración. */
export function inicioFranja(franja: Franja): number {
  const f = sendaCtx().config.reloj.franjas.find((x) => x.id === franja);
  if (!f) throw new Error(`franja desconocida ${franja}`);
  return f.desde;
}

/** Senda en el mapa con el reloj fijado (sin vigilia: la última acampada se mueve con el reloj). */
export function enMapaA(reloj: number, base: RunState = nueva()): RunState {
  return { ...base, reloj, ultimaAcampada: reloj };
}

/** Senda en el mapa de noche: el reloj al empezar la franja «noche» del día 1. */
export function deNoche(base: RunState = nueva()): RunState {
  return enMapaA(inicioFranja("noche"), base);
}

/** Senda en el mapa con el plazo ya vencido por más de una hora. */
export function plazoVencido(base: RunState = nueva()): RunState {
  const reloj = deadline(sendaCtx(), base) + 61;
  return { ...base, reloj, ultimaAcampada: reloj };
}

/** Senda en el mapa en vigilia: la última acampada, más de `vigilia.horas` por detrás. */
export function enVigilia(base: RunState = nueva()): RunState {
  const horas = sendaCtx().config.reloj.vigilia.horas;
  return { ...base, ultimaAcampada: base.reloj - horas * 60 - 60 };
}

/** Despliegue de una victoria segura: un solo rival de rango 1 y la compañía con todos sus PV. */
export function victoriaSegura(base: RunState = nueva()): RunState {
  const run = marchar(base);
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  const primera = p.rival.units[0];
  if (!primera) throw new Error("rival sin unidades");
  return {
    ...run,
    pendiente: {
      ...p,
      rival: { ...p.rival, units: [{ unitId: primera.unitId, rank: 1 }] },
      ajustesRival: [p.ajustesRival[0] ?? []],
    },
  };
}

/** Despliegue de una derrota segura: la compañía a 1 PV y 5 rivales de rango 2. */
export function derrotaSegura(base: RunState = nueva()): RunState {
  const run = marchar(base);
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  const n = p.rival.units.length;
  if (n === 0) throw new Error("rival sin unidades");
  // Se repiten las unidades del rival sorteado (sus ajustes de luz no dependen del rango).
  const idx = [0, 1, 2, 3, 4].map((i) => i % n);
  return {
    ...run,
    compania: run.compania.map((u) => ({ ...u, pv: 1 })),
    pendiente: {
      ...p,
      rival: {
        ...p.rival,
        units: idx.map((i) => ({ unitId: p.rival.units[i]?.unitId ?? "", rank: 2 })),
      },
      ajustesRival: idx.map((i) => p.ajustesRival[i] ?? []),
      malheridas: run.compania.map((u) => u.key),
    },
  };
}

/**
 * Senda en fase «botin»: victoria segura jugada con playBattle y resuelta con resolveBattle. `galonesU1` fija los
 * galones de la primera unidad (por ejemplo, el umbral de su rango siguiente para forzar un ascenso).
 */
export function enBotin(galonesU1?: number): RunState {
  const ctx = sendaCtx();
  const run = desplegarTodas(victoriaSegura());
  const { state, events } = playBattle(ctx, battleSetup(ctx, run));
  const r = resolveBattle(ctx, run, { state, events });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  if (r.run.fase !== "botin") throw new Error(`la victoria segura acabó en ${r.run.fase}`);
  if (galonesU1 === undefined) return r.run;
  return {
    ...r.run,
    compania: r.run.compania.map((u, i) => (i === 0 ? { ...u, galones: galonesU1 } : u)),
  };
}

/** Escribe el guardado solo si la clave está vacía (recargar no pisa lo que guarde el juego). */
export async function inyectar(page: Page, run: RunState | string): Promise<void> {
  const texto = typeof run === "string" ? run : serializeRun(run);
  await page.addInitScript(
    ([clave, valor]) => {
      if (window.localStorage.getItem(clave) === null) window.localStorage.setItem(clave, valor);
    },
    [CLAVE_SENDA, texto] as const,
  );
}

/** Sustituye el guardado en una página ya abierta (para encadenar situaciones en un mismo test). */
export async function reemplazar(page: Page, run: RunState | string): Promise<void> {
  const texto = typeof run === "string" ? run : serializeRun(run);
  await page.evaluate(([clave, valor]) => window.localStorage.setItem(clave, valor), [
    CLAVE_SENDA,
    texto,
  ] as const);
}

/** Lee el RunState que el juego ha guardado. */
export async function leerGuardado(page: Page): Promise<RunState> {
  const t = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA);
  if (t === null) throw new Error("sin guardado");
  return JSON.parse(t) as RunState;
}

/** Entra en La Senda y pulsa «Continuar». */
export async function continuar(page: Page): Promise<void> {
  await page.goto(`/?modo=senda&${RAPIDO}`);
  await page.getByTestId("senda-continuar").click();
}

/** No hay desplazamiento horizontal en la página. */
export async function sinDesplazamientoHorizontal(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
}
