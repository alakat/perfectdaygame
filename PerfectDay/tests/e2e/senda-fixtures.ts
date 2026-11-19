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
  arrivals,
  type Franja,
  type RunAction,
  type RunState,
  type RunUnit,
  type SendaCtx,
  type TipoParada,
} from "../../packages/senda/src/index";

export const CLAVE_SENDA = "perfectday.senda.run.v1";
export const CLAVE_BATALLA = "perfectday.senda.batalla.v1";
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

// ── R2: paradas, reliquias y aflicciones ─────────────────────────────────────────────────────────

/** La misma senda con la primera parada elegible convertida en `tipo` (las paradas son datos planos). */
export function conPrimeraParada(tipo: TipoParada, base: RunState = nueva()): RunState {
  const id = arrivals(sendaCtx(), base)[0]?.paradaId;
  const p = id ? base.paradas[id] : undefined;
  if (!id || !p) throw new Error("sin parada elegible");
  return { ...base, paradas: { ...base.paradas, [id]: { ...p, tipo } } };
}

/** Senda ante una parada de `tipo`: se convierte la primera elegible y se marcha a ella con el núcleo. */
export function enParada(tipo: TipoParada, base: RunState = nueva()): RunState {
  const run = marchar(conPrimeraParada(tipo, base));
  if (run.fase === "malEncuentro") throw new Error("mal encuentro inesperado");
  return run;
}

/**
 * Senda ante la encrucijada `encuentroId`: el encuentro lo sortea el núcleo con la semilla, así que se prueban
 * semillas a partir de SEMILLA hasta que sale. `preparar` ajusta la senda antes de marchar (provisiones…).
 */
export function enEncuentro(
  encuentroId: string,
  preparar: (run: RunState) => RunState = (r) => r,
): RunState {
  for (let seed = SEMILLA; seed < SEMILLA + 3000; seed++) {
    const run = enParada("encrucijada", preparar(nueva(seed)));
    if (run.pendiente?.fase === "encrucijada" && run.pendiente.encuentroId === encuentroId)
      return run;
  }
  throw new Error(`no sale el encuentro ${encuentroId}`);
}

/** Una aflicción de la configuración que no es la de la vigilia (la vigilia no ocupa hueco). */
export function afliccionDePrueba(): { readonly id: string; readonly duracion: number } {
  const c = sendaCtx().config;
  const a = c.aflicciones.lista.find((x) => x.id !== c.reloj.vigilia.afliccion);
  if (!a) throw new Error("sin aflicciones");
  return a;
}

/** La unidad `key` con una aflicción añadida al final de su lista (con su duración de la configuración). */
export function conAfliccion(run: RunState, key = "u1", id = afliccionDePrueba().id): RunState {
  const def = sendaCtx().config.aflicciones.lista.find((a) => a.id === id);
  if (!def) throw new Error(`aflicción desconocida ${id}`);
  return {
    ...run,
    compania: run.compania.map((u) =>
      u.key === key
        ? { ...u, aflicciones: [...u.aflicciones, { id, restantes: def.duracion }] }
        : u,
    ),
  };
}

/** La compañía herida (un tercio de sus PV), para que curar y descansar se noten. */
export function herida(base: RunState = nueva()): RunState {
  return {
    ...base,
    compania: base.compania.map((u) => ({ ...u, pv: Math.max(1, Math.floor(u.pv / 3)) })),
  };
}

/** La compañía completa (`compania.max`), con copias de sus unidades con keys nuevas. */
export function companiaLlena(base: RunState = nueva()): RunState {
  const max = sendaCtx().config.compania.max;
  const extra: RunUnit[] = [];
  let n = base.unidadesCreadas;
  for (let i = base.compania.length; i < max; i++) {
    const modelo = base.compania[i % base.compania.length];
    if (!modelo) break;
    n += 1;
    extra.push({ ...modelo, key: `u${n}`, nombre: `${modelo.nombre} ${n}` });
  }
  return { ...base, compania: [...base.compania, ...extra], unidadesCreadas: n };
}

/** Sin riesgo de mal encuentro en el acto: el tope de malos encuentros ya alcanzado (BRIEF-C §5.1). */
export function sinMalosEncuentros(base: RunState = nueva()): RunState {
  return { ...base, malosEncuentrosActo: sendaCtx().config.malosEncuentros.maxPorActo };
}

/** Botín tras vencer una parada de `tipo` (élite o jefe dan reliquias y un pacto), con una victoria segura. */
export function enBotinDe(tipo: "batalla" | "elite" | "jefe", base: RunState = nueva()): RunState {
  const ctx = sendaCtx();
  const run = desplegarTodas(victoriaSegura(conPrimeraParada(tipo, base)));
  const { state, events } = playBattle(ctx, battleSetup(ctx, run));
  const r = resolveBattle(ctx, run, { state, events });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  if (r.run.fase !== "botin") throw new Error(`la victoria segura acabó en ${r.run.fase}`);
  return r.run;
}

/**
 * Senda en fase «malEncuentro» (BRIEF-C §5.1): se genera con una copia de la configuración con
 * `probMarchaNocturna` y `probAlRaso` a 1 y el reloj de noche, marchando a la primera parada (origen «marcha»)
 * o acampando al raso hasta el alba (origen «acampada»). El `configHash` es el de la configuración real. Se
 * prueban semillas hasta que el encuentro cumple `vale` (por ejemplo, que tenga una opción con coste).
 */
export function enMalEncuentro(
  origen: "marcha" | "acampada",
  vale: (run: RunState) => boolean = () => true,
  preparar: (run: RunState) => RunState = (r) => r,
): RunState {
  const ctx = sendaCtx();
  const me = ctx.config.malosEncuentros;
  const ctxMal: SendaCtx = {
    ...ctx,
    config: { ...ctx.config, malosEncuentros: { ...me, probMarchaNocturna: 1, probAlRaso: 1 } },
  };
  for (let seed = SEMILLA; seed < SEMILLA + 3000; seed++) {
    const base = preparar(deNoche(nueva(seed)));
    const action: RunAction =
      origen === "marcha"
        ? { type: "elegirParada", paradaId: arrivals(ctx, base)[0]?.paradaId ?? "" }
        : { type: "descansar", descanso: "acamparAlba" };
    const r = applyAction(ctxMal, base, action);
    if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
    if (r.run.fase !== "malEncuentro") throw new Error("no sale el mal encuentro");
    const run = { ...r.run, configHash: base.configHash };
    if (vale(run)) return run;
  }
  throw new Error("ningún mal encuentro cumple la condición");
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

// ── R3: enseñanzas, crónica y desbloqueos ─────────────────────────────────────────────────────────

export const CLAVE_CRONICA = "perfectday.senda.cronica.v1";

/** La unidad `key` con una enseñanza añadida (id del catálogo o de `ensenanzas.deLuz`). */
export function conEnsenanza(
  run: RunState,
  tipo: "arma" | "hechizo" | "apoyo",
  id: string,
  key = "u1",
): RunState {
  return {
    ...run,
    compania: run.compania.map((u) =>
      u.key === key ? { ...u, ensenanzas: [...u.ensenanzas, { tipo, id }] } : u,
    ),
  };
}

/** Senda en el mapa con el reloj al empezar la franja `franja` del día 1 (sin vigilia). */
export function enFranja(franja: Franja, base: RunState = nueva()): RunState {
  return enMapaA(inicioFranja(franja), base);
}

/** Ids de desbloqueo de la configuración: el de una compañía y el que otorga una ascensión. */
export function desbloqueoDeCompania(companyId: string): string {
  const c = sendaCtx().config.companias.find((x) => x.id === companyId);
  if (!c?.desbloqueo) throw new Error(`la compañía ${companyId} no tiene desbloqueo`);
  return c.desbloqueo;
}
export function desbloqueoDeAscension(nivel: number): string {
  const d = sendaCtx().config.desbloqueos.find(
    (x) => x.otorga.kind === "ascension" && x.otorga.nivel === nivel,
  );
  if (!d) throw new Error(`sin desbloqueo para la ascensión ${nivel}`);
  return d.id;
}

/** Crónica mínima con estos desbloqueos (formato de apps/client/src/game/senda/cronica.ts). */
export function cronicaCon(desbloqueos: readonly string[]): string {
  return JSON.stringify({
    version: 1,
    sendas: 0,
    victorias: 0,
    diasPerfectos: 0,
    sendasPerfectas: 0,
    mejores: [],
    epitafios: [],
    desbloqueos,
    mejoresDelDia: {},
    firmas: [],
  });
}

/** Escribe la crónica antes de cargar la página, solo si la clave está vacía. */
export async function inyectarCronica(page: Page, texto: string): Promise<void> {
  await page.addInitScript(
    ([clave, valor]) => {
      if (window.localStorage.getItem(clave) === null) window.localStorage.setItem(clave, valor);
    },
    [CLAVE_CRONICA, texto] as const,
  );
}

/** Lee la crónica que el juego ha guardado (null si no hay). */
export async function leerCronica(page: Page): Promise<Record<string, unknown> | null> {
  const t = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_CRONICA);
  return t === null ? null : (JSON.parse(t) as Record<string, unknown>);
}

/** Senda con la victoria sobre el jefe del primer acto anotada en su crónica de eventos (hito de desbloqueo). */
export function conJefeDelPrimerActo(run: RunState = nueva()): RunState {
  const jefe = Object.values(run.paradas).find((p) => p.tipo === "jefe" && p.acto === 1);
  if (!jefe) throw new Error("sin jefe del primer acto");
  return {
    ...run,
    cronica: [
      ...run.cronica,
      {
        tipo: "batallaResuelta",
        paradaId: jefe.id,
        ganada: true,
        motivo: "victoria",
        ut: 1,
        rival: "jefe",
        masValiosa: null,
        reloj: run.reloj,
        luz: "dia",
      },
    ],
  };
}

/**
 * Senda en un mercado que vende una enseñanza que cumple `vale` (las ofertas las sortea el núcleo con la semilla:
 * se prueban semillas). Las provisiones se suben al precio del artículo más caro para poder comprar.
 */
export function enMercadoConEnsenanza(
  vale: (e: { readonly tipo: string; readonly id: string }) => boolean = () => true,
  preparar: (run: RunState) => RunState = (r) => r,
): { readonly run: RunState; readonly articuloId: string } {
  for (let seed = SEMILLA; seed < SEMILLA + 3000; seed++) {
    const run = enParada("mercado", preparar(nueva(seed)));
    const p = run.pendiente;
    if (p?.fase !== "mercado") continue;
    const a = p.articulos.find((x) => x.tipo === "ensenanza" && x.ensenanza && vale(x.ensenanza));
    if (!a) continue;
    const caro = Math.max(...p.articulos.map((x) => x.coste.provisiones));
    return { run: { ...run, provisiones: Math.max(run.provisiones, caro) }, articuloId: a.id };
  }
  throw new Error("ningún mercado vende esa enseñanza");
}

/** Botín de una victoria segura que ofrece una enseñanza (se prueban semillas). */
export function enBotinConEnsenanza(): RunState {
  const ctx = sendaCtx();
  for (let seed = SEMILLA; seed < SEMILLA + 200; seed++) {
    const run = desplegarTodas(victoriaSegura(nueva(seed)));
    const { state, events } = playBattle(ctx, battleSetup(ctx, run));
    const r = resolveBattle(ctx, run, { state, events });
    if (!r.ok || r.run.pendiente?.fase !== "botin") continue;
    if (r.run.pendiente.opciones.some((o) => o.efectos.some((e) => e.kind === "ensenanza")))
      return r.run;
  }
  throw new Error("ningún botín ofrece una enseñanza");
}
