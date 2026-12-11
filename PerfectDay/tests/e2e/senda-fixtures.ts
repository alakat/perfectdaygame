// La Senda (DEC-054), carril C: constructor de guardados para los E2E. Los E2E no dependen del resultado de una
// batalla ni del tramo al que se llegaría jugando (el carril S recalibra senda.json): parten de createRun, avanzan
// con applyAction, ajustan una copia del RunState y la inyectan con serializeRun. Los tramos y los números
// esperados se leen de la configuración y de las funciones del núcleo, nunca se escriben a mano. v2 (ESP-012
// §8.2): claves `…v2`, reloj en tramos, Experiencia, plazas y modo; todas las inyecciones llevan la crónica con
// todos los desbloqueos (`cronicaCompleta()`), salvo que el test pase otra.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import {
  loadCatalog,
  withRuleset,
  loadTiledMap,
  parseSendaConfig,
  type Attr,
} from "../../packages/content/src/index";
import {
  applyAction,
  battleSetup,
  createRun,
  deadline,
  legalActions,
  playBattle,
  resolveBattle,
  rivalCatalog,
  serializeRun,
  arrivals,
  type Franja,
  type Llegada,
  type RunAction,
  type RunEvent,
  type RunState,
  type RunUnit,
  type SendaCtx,
  type TipoParada,
} from "../../packages/senda/src/index";

export const CLAVE_SENDA = "perfectday.senda.run.v2";
export const CLAVE_BATALLA = "perfectday.senda.batalla.v2";
/** Claves de la versión 1: solo para probar que se descartan. */
export const CLAVE_SENDA_V1 = "perfectday.senda.run.v1";
export const CLAVE_BATALLA_V1 = "perfectday.senda.batalla.v1";
/** Opciones de URL para acelerar: sin animaciones y sin pausa de la IA rival. */
export const RAPIDO = "anim=0&ia=0";
export const SEMILLA = 20261119;

const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../packages/content/data");

let cache: SendaCtx | null = null;

/** Contexto con el catálogo, los mapas empaquetados y senda.json, leídos de packages/content/data. */
export function sendaCtx(): SendaCtx {
  if (cache) return cache;
  const base = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!base.ok) throw new Error(JSON.stringify(base.errors));
  // DEC-096: el mismo conjunto de reglas que carga el cliente (`reglas.json › activo`).
  const cat = { catalog: withRuleset(base.catalog) };
  const maps = readdirSync(join(DATA, "maps"))
    .filter((f) => f.endsWith(".tmj"))
    .sort()
    .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), cat.catalog));
  const cfg = parseSendaConfig(
    JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")),
    cat.catalog.rules.reglas,
  );
  if (!cfg.ok) throw new Error(cfg.errors.join("; "));
  cache = { catalog: cat.catalog, maps, config: cfg.config };
  return cache;
}

/** Senda nueva (por defecto, «guardia» y con muerte permanente, el modo por defecto de los tests). */
export function nueva(seed = SEMILLA, companyId?: string, muertePermanente = true): RunState {
  const ctx = sendaCtx();
  const r = createRun(ctx, {
    seed,
    companyId: companyId ?? "guardia",
    muertePermanente,
    desbloqueos: todosLosDesbloqueos(),
  });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

/** Senda nueva en el modo pedido: `clasico` true, sin muerte permanente. */
export function enModo(clasico: boolean, seed = SEMILLA, companyId?: string): RunState {
  return nueva(seed, companyId, !clasico);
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

/** Las unidades que propone la pantalla de despliegue: las primeras `maximo` no bloqueadas (regla cerrada 21). */
export function propuesta(run: RunState): readonly string[] {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  return run.compania
    .filter((u) => !p.bloqueadas.includes(u.key))
    .slice(0, p.maximo)
    .map((u) => u.key);
}

/** Despliega la propuesta de la pantalla (todas las que caben, en el orden de la compañía). */
export function desplegarTodas(run: RunState): RunState {
  return aplicar(run, { type: "desplegar", unidades: propuesta(run) });
}

/** Tramo (desde el alba del día 1) en que empieza una franja del día 1, según la configuración. */
export function inicioFranja(franja: Franja): number {
  const c = sendaCtx().config.reloj;
  const i = c.franjas.findIndex((x) => x.id === franja);
  if (i < 0) throw new Error(`franja desconocida ${franja}`);
  return i * c.tramosPorFranja;
}

/** Reloj del tramo `tramo` (desde 1) de la franja `franja` del día `dia` (desde 1). */
export function relojDe(franja: Franja, tramo = 1, dia = 1): number {
  const T = sendaCtx().config.reloj.tramosPorFranja;
  return (dia - 1) * 4 * T + inicioFranja(franja) + (tramo - 1);
}

/** Senda en el mapa en el tramo `tramo` de la franja `franja` del día `dia` (sin vigilia). */
export function enTramo(franja: Franja, tramo = 1, dia = 1, base: RunState = nueva()): RunState {
  return enMapaA(relojDe(franja, tramo, dia), base);
}

/** La senda con `n` plazas de despliegue compradas (entre las iniciales y el máximo). */
export function conPlazas(run: RunState, n: number): RunState {
  return { ...run, plazas: n };
}

/** La unidad `key` muerta: sale de la compañía, entra en `muertas` y deja su evento en la crónica de la senda. */
export function conMuerta(run: RunState, key = "u1", paradaId = "a1e1p0"): RunState {
  const u = run.compania.find((x) => x.key === key);
  if (!u) throw new Error(`sin unidad ${key}`);
  const muerte: RunEvent = {
    tipo: "unidadMuerta",
    unidad: u.key,
    nombre: u.nombre,
    paradaId,
    causa: run.muertePermanente ? "muertePermanente" : "cicatrices",
  };
  return {
    ...run,
    compania: run.compania.filter((x) => x.key !== key),
    muertas: [...run.muertas, { ...u, pv: 0 }],
    cronica: [...run.cronica, muerte],
  };
}

/** Senda en el mapa con el reloj fijado (sin vigilia: la última acampada se mueve con el reloj). */
export function enMapaA(reloj: number, base: RunState = nueva()): RunState {
  return { ...base, reloj, ultimaAcampada: reloj };
}

/** Senda en el mapa de noche: el reloj al empezar la franja «noche» del día 1. */
export function deNoche(base: RunState = nueva()): RunState {
  return enMapaA(inicioFranja("noche"), base);
}

/** Senda en el mapa con el plazo ya vencido (un tramo después del plazo). */
export function plazoVencido(base: RunState = nueva()): RunState {
  const reloj = deadline(sendaCtx(), base) + 1;
  return { ...base, reloj, ultimaAcampada: reloj };
}

/** Senda en el mapa en vigilia: la última acampada, más de `vigilia.tramos` por detrás. */
export function enVigilia(base: RunState = nueva()): RunState {
  const tramos = sendaCtx().config.reloj.vigilia.tramos;
  return { ...base, ultimaAcampada: base.reloj - tramos - 1 };
}

/** Despliegue de una victoria segura: un solo rival de rango 1 y la compañía con todos sus PV. */
export function victoriaSegura(base: RunState = nueva()): RunState {
  const run = marchar(base);
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  const asalto = p.rival.asaltos[0];
  const primera = asalto?.units[0];
  if (!asalto || !primera) throw new Error("rival sin unidades");
  return {
    ...run,
    pendiente: {
      ...p,
      rival: {
        ...p.rival,
        refuerzosPlazo: 0,
        asaltos: [{ ...asalto, units: [{ unitId: primera.unitId, rank: 1, sentencia: false }] }],
      },
      asaltos: 1,
      ajustesRival: [p.ajustesRival[0] ?? []],
    },
  };
}

/** Despliegue de una derrota segura: la compañía a 1 PV y 5 rivales de rango 2. */
export function derrotaSegura(base: RunState = nueva()): RunState {
  const run = marchar(base);
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  const asalto = p.rival.asaltos[0];
  const n = asalto?.units.length ?? 0;
  if (!asalto || n === 0) throw new Error("rival sin unidades");
  // Se repiten las unidades del rival sorteado (sus ajustes de luz no dependen del rango).
  const idx = [0, 1, 2, 3, 4].map((i) => i % n);
  return {
    ...run,
    compania: run.compania.map((u) => ({ ...u, pv: 1 })),
    pendiente: {
      ...p,
      rival: {
        ...p.rival,
        asaltos: [
          {
            ...asalto,
            units: idx.map((i) => ({
              unitId: asalto.units[i]?.unitId ?? "",
              rank: 2,
              sentencia: false,
            })),
          },
        ],
      },
      asaltos: 1,
      ajustesRival: idx.map((i) => p.ajustesRival[i] ?? []),
      malheridas: run.compania.map((u) => u.key),
    },
  };
}

/**
 * Senda en fase «botin»: victoria segura jugada con playBattle y resuelta con resolveBattle. `experienciaU1` fija
 * la Experiencia de la primera unidad (por ejemplo, el umbral de su rango siguiente para forzar un ascenso).
 */
export function enBotin(experienciaU1?: number): RunState {
  const ctx = sendaCtx();
  const run = desplegarTodas(victoriaSegura());
  const { state, events } = playBattle(ctx, battleSetup(ctx, run));
  const r = resolveBattle(ctx, run, { state, events });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  if (r.run.fase !== "botin") throw new Error(`la victoria segura acabó en ${r.run.fase}`);
  if (experienciaU1 === undefined) return r.run;
  return {
    ...r.run,
    compania: r.run.compania.map((u, i) => (i === 0 ? { ...u, experiencia: experienciaU1 } : u)),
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

/**
 * Escribe el guardado solo si la clave está vacía (recargar no pisa lo que guarde el juego) y, con él, la crónica
 * con todos los desbloqueos (`cronicaCompleta()`); `cronica: null` no escribe ninguna y un texto escribe ese.
 */
export async function inyectar(
  page: Page,
  run: RunState | string,
  opts: { readonly cronica?: string | null } = {},
): Promise<void> {
  const texto = typeof run === "string" ? run : serializeRun(run);
  const cronica = opts.cronica === undefined ? cronicaCompleta() : opts.cronica;
  if (cronica !== null) await inyectarCronica(page, cronica);
  await page.addInitScript(
    ([clave, valor]) => {
      if (window.localStorage.getItem(clave) === null) window.localStorage.setItem(clave, valor);
    },
    [CLAVE_SENDA, texto] as const,
  );
}

/**
 * Senda en fase «batalla» con su registro de batalla ya terminado (jugado con playBattle), para que el cliente la
 * retome, la resuelva y enseñe «Tras la batalla» sin depender de jugarla en el navegador. Se prueban semillas a
 * partir de SEMILLA hasta que el resultado cumple `vale` (por ejemplo, una victoria con una muerte).
 */
export function batallaTerminada(
  vale: (r: {
    readonly ganada: boolean;
    readonly caidas: readonly string[];
    readonly run: RunState;
  }) => boolean,
  preparar: (run: RunState) => RunState = (r) => r,
  base: (seed: number) => RunState = (seed) => nueva(seed),
): { readonly run: RunState; readonly registro: string } {
  const ctx = sendaCtx();
  for (let seed = SEMILLA; seed < SEMILLA + 400; seed++) {
    const despliegue = preparar(marchar(base(seed)));
    if (despliegue.fase !== "despliegue") continue;
    const run = desplegarTodas(despliegue);
    const setup = battleSetup(ctx, run);
    const { state, events, atascada } = playBattle(ctx, setup);
    if (atascada || state.status !== "ended") continue;
    const ganada = state.winner === "A";
    const caidas = Object.entries(setup.unidades)
      .filter(([id]) => state.units[id]?.side === "A" && state.units[id]?.alive === false)
      .map(([, key]) => key);
    if (!vale({ ganada, caidas, run })) continue;
    const registro = JSON.stringify({
      paradaId: setup.paradaId,
      asalto: setup.asalto,
      seed: setup.seed,
      eventos: events,
    });
    return { run, registro };
  }
  throw new Error("ninguna batalla cumple la condición");
}

/** Inyecta la senda en batalla y su registro (solo si las claves están vacías). */
export async function inyectarBatalla(
  page: Page,
  b: { readonly run: RunState; readonly registro: string },
): Promise<void> {
  await inyectar(page, b.run);
  await page.addInitScript(
    ([clave, valor]) => {
      if (window.localStorage.getItem(clave) === null) window.localStorage.setItem(clave, valor);
    },
    [CLAVE_BATALLA, b.registro] as const,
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

/** Ids de todos los desbloqueos de senda.json. */
export function todosLosDesbloqueos(): readonly string[] {
  return sendaCtx().config.desbloqueos.map((d) => d.id);
}

/** Crónica con todos los desbloqueos de senda.json (ESP-012 §8.2): la inyectan todas las fixtures. */
export function cronicaCompleta(): string {
  return cronicaCon(todosLosDesbloqueos());
}

/** Crónica mínima con estos desbloqueos (formato v2 de apps/client/src/game/senda/cronica.ts). */
export function cronicaCon(
  desbloqueos: readonly string[],
  reliquiasVistas: readonly string[] = [],
): string {
  return JSON.stringify({
    version: 2,
    sendas: 0,
    victorias: 0,
    diasPerfectos: 0,
    sendasPerfectas: 0,
    mejores: [],
    epitafios: [],
    desbloqueos,
    mejoresDelDia: {},
    firmas: [],
    reliquiasVistas,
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
        tramos: 1,
        asaltos: 1,
        plantillaId: "jefe",
        unidadesRival: 1,
        participantes: [],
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

// ── R2 (C2-01): en el mapa, pulsar una parada la selecciona y «Marchar» confirma ─────────────────────

/** Selecciona una parada del mapa: el panel de detalle enseña su llegada o por qué no se puede elegir. */
export async function elegirParada(page: Page, paradaId: string): Promise<void> {
  await page.getByTestId(`senda-nodo-${paradaId}`).click();
  await page.locator(`[data-testid="senda-mapa-detalle"][data-parada="${paradaId}"]`).waitFor();
}

/** Selecciona una parada elegible y pulsa «Marchar». */
export async function marcharA(page: Page, paradaId: string): Promise<void> {
  await elegirParada(page, paradaId);
  await page.getByTestId("senda-marchar").click();
}

/**
 * Senda en el mapa cuya primera parada elegible, convertida en `tipo`, tiene un rival que cumple `vale` (avisos,
 * asaltos…). El rival lo sortea el núcleo con la semilla, así que se prueban semillas a partir de SEMILLA.
 */
export function conRivalQue(
  vale: (rival: NonNullable<Llegada["rival"]>) => boolean,
  tipo: TipoParada = "batalla",
): RunState {
  const ctx = sendaCtx();
  for (let seed = SEMILLA; seed < SEMILLA + 3000; seed++) {
    const run = conPrimeraParada(tipo, nueva(seed));
    const rival = arrivals(ctx, run)[0]?.rival;
    if (rival && vale(rival)) return run;
  }
  throw new Error("ningún rival cumple la condición");
}

/** La senda en el mapa justo después de la primera parada (la primera elegible, ya visitada). */
export function trasLaPrimeraParada(base: RunState): RunState {
  const primera = arrivals(sendaCtx(), base)[0];
  if (!primera) throw new Error("sin llegadas");
  return { ...base, fase: "mapa", pendiente: null, visitadas: [primera.paradaId] };
}

/** Crónica con todos los desbloqueos y las reliquias, pactos y maldiciones `vistas` ya descubiertas. */
export function cronicaConVistas(vistas: readonly string[]): string {
  return cronicaCon(todosLosDesbloqueos(), vistas);
}

// ── R2 (C2-05): relevo entre asaltos ─────────────────────────────────────────────────────────────

/**
 * Despliegue de una parada con varios asaltos y rivales débiles: cada asalto conserva su nombre y su despliegue
 * pero lleva una sola unidad de rango 1 (la primera de su asalto). `base`, en el mapa ante esa parada.
 */
export function asaltosSeguros(base: RunState): RunState {
  const run = marchar(base);
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  if (p.asaltos < 2) throw new Error("la parada tiene un solo asalto");
  return {
    ...run,
    pendiente: {
      ...p,
      rival: {
        ...p.rival,
        refuerzosPlazo: 0,
        asaltos: p.rival.asaltos.map((a) => ({
          ...a,
          units: a.units.slice(0, 1).map((u) => ({ ...u, rank: 1, sentencia: false })),
        })),
      },
      ajustesRival: [p.ajustesRival[0] ?? []],
    },
  };
}

/**
 * Mapa ante una parada de dos asaltos o más: la primera elegible convertida en jefe del acto 1 (sus plantillas
 * tienen dos asaltos; el rival lo sortea el núcleo y se busca desde SEMILLA).
 */
export function anteAsaltos(muertePermanente = true): RunState {
  const r = conRivalQue((x) => x.asaltos.length >= 2, "jefe");
  return muertePermanente ? r : { ...r, muertePermanente: false };
}

/**
 * Senda en el relevo (fase «despliegue» con `pendiente.asalto === 2`, BRIEF-C, regla cerrada 9): se gana el primer
 * asalto con el núcleo (`playBattle` y `resolveBattle`) y, si `caida` no es null, esa unidad acaba el asalto en el
 * suelo, de modo que queda en `pendiente.bloqueadas`.
 */
export function enRelevo(base: RunState = anteAsaltos(), caida: string | null = "u1"): RunState {
  const ctx = sendaCtx();
  const run = desplegarTodas(asaltosSeguros(base));
  const setup = battleSetup(ctx, run);
  const { state, events } = playBattle(ctx, setup);
  if (state.winner !== "A") throw new Error("el primer asalto no se ganó");
  const mid = caida
    ? Object.entries(setup.unidades).find(([, key]) => key === caida)?.[0]
    : undefined;
  const st =
    mid && state.units[mid]
      ? { ...state, units: { ...state.units, [mid]: { ...state.units[mid], alive: false } } }
      : state;
  const r = resolveBattle(ctx, run, { state: st, events });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  if (r.run.pendiente?.fase !== "despliegue" || r.run.pendiente.asalto !== 2)
    throw new Error(`el relevo acabó en ${r.run.fase}`);
  return r.run;
}

/**
 * Primer asalto de una parada de dos asaltos, ya jugado y ganado con el núcleo (`playBattle`), con alguna caída
 * propia: la senda en fase «batalla» y su registro de batalla para que el cliente lo retome y lo resuelva.
 */
export function primerAsaltoGanado(): {
  readonly run: RunState;
  readonly registro: string;
  readonly caidas: readonly string[];
} {
  const ctx = sendaCtx();
  for (let seed = SEMILLA; seed < SEMILLA + 400; seed++) {
    let base: RunState;
    try {
      base = conPrimeraParada("jefe", nueva(seed));
      if ((arrivals(ctx, base)[0]?.rival?.asaltos.length ?? 0) < 2) continue;
    } catch {
      continue;
    }
    const run = desplegarTodas(asaltosSeguros(base));
    const setup = battleSetup(ctx, run);
    const { state, events, atascada } = playBattle(ctx, setup);
    if (atascada || state.winner !== "A") continue;
    const caidas = Object.entries(setup.unidades)
      .filter(([id]) => state.units[id]?.alive === false)
      .map(([, key]) => key);
    if (caidas.length === 0 || caidas.length === run.compania.length) continue;
    const registro = JSON.stringify({
      paradaId: setup.paradaId,
      asalto: setup.asalto,
      seed: setup.seed,
      eventos: events,
    });
    return { run, registro, caidas };
  }
  throw new Error("ningún primer asalto ganado con caídas");
}

/**
 * Despliegue cuya primera unidad rival lleva Sentencia (la Sentencia solo sale desde el acto 2: se marca a mano,
 * como hace el núcleo al generar el rival, y se añade el aviso «sentencia» en su sitio, el primero; ESP-012 §4.4,
 * reglas 11 y 15). Solo para probar cómo lo enseña la interfaz.
 */
export function conSentencia(run: RunState): RunState {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  return {
    ...run,
    pendiente: {
      ...p,
      rival: {
        ...p.rival,
        asaltos: p.rival.asaltos.map((a, i) =>
          i === 0 ? { ...a, units: a.units.map((u, j) => ({ ...u, sentencia: j === 0 })) } : a,
        ),
        avisos: ["sentencia", ...p.rival.avisos.filter((x) => x !== "sentencia")],
      },
    },
  };
}

/** Sustituye el guardado de la senda y el registro de batalla en una página ya abierta. */
export async function reemplazarBatalla(
  page: Page,
  b: { readonly run: RunState; readonly registro: string },
): Promise<void> {
  await reemplazar(page, b.run);
  await page.evaluate(([clave, valor]) => window.localStorage.setItem(clave, valor), [
    CLAVE_BATALLA,
    b.registro,
  ] as const);
}

// ── R2 (C2-06): ascenso ──────────────────────────────────────────────────────────────────────────

/**
 * Senda en la fase «ascenso»: la primera unidad llega al umbral de rango 2 y se elige la primera opción de botín
 * que lo dispara (con el núcleo). `opciones` sustituye, si se da, los atributos ofrecidos del primer punto.
 */
export function enAscenso(opciones?: readonly Attr[]): RunState {
  const ctx = sendaCtx();
  const umbral = ctx.config.experiencia.umbrales["2"];
  if (umbral === undefined) throw new Error("sin umbral de rango 2");
  const run = enBotin(umbral);
  const p = run.pendiente;
  if (p?.fase !== "botin") throw new Error("sin botín");
  for (const o of p.opciones) {
    if (!o.disponible) continue;
    const u = run.compania[0]?.key;
    const r = applyAction(ctx, run, {
      type: "elegirBotin",
      opcionId: o.id,
      ...(o.pideUnidad && u ? { unidad: u } : {}),
    });
    if (!r.ok || r.run.pendiente?.fase !== "ascenso") continue;
    if (!opciones) return r.run;
    return { ...r.run, pendiente: { ...r.run.pendiente, opciones } };
  }
  throw new Error("ninguna opción de botín lleva al ascenso");
}

/**
 * Elige la carta `i` del botín (C2-07): la pulsa, elige su unidad si la pide y pulsa «Continuar», que solo aparece
 * con una carta (y su unidad) elegida.
 */
export async function elegirBotin(page: Page, i: number, unidad?: string): Promise<void> {
  await page.getByTestId(`senda-botin-${i}`).click();
  if (unidad !== undefined) await page.getByTestId(`senda-botin-unidad-${unidad}`).click();
  await page.getByTestId("senda-botin-continuar").click();
}

// ── R3 (C3-03 y C3-05): enseñanzas de rival, jefe final y recorrido ────────────────────────────────

/** Ids de las enseñanzas de rival (`rivales.ensenables`) que lleva la unidad rival `unitId` (acciones y apoyo). */
export function ensenablesDe(unitId: string): readonly string[] {
  const ctx = sendaCtx();
  const def = rivalCatalog(ctx).units[unitId];
  if (!def) return [];
  const piezas = [...def.actions, ...(def.supportId !== undefined ? [def.supportId] : [])];
  return piezas.filter((id) => ctx.config.rivales.ensenables.some((e) => e.id === id));
}

/**
 * Despliegue (ya marchado) con el rival reducido a una sola unidad de rango 1, sin recargo y con un solo asalto: la
 * unidad `elegir` de entre las de todos sus asaltos (por defecto, la primera).
 */
export function rivalDebil(
  run: RunState,
  elegir: (unitId: string) => boolean = () => true,
  /** Ola 7: unidad que sustituye a la elegida (por defecto, la propia elegida). */
  sustituta?: string,
): RunState | null {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") return null;
  const asalto = p.rival.asaltos[0];
  const u = p.rival.asaltos.flatMap((a) => a.units).find((x) => elegir(x.unitId));
  if (!asalto || !u) return null;
  const unitId = sustituta ?? u.unitId;
  return {
    ...run,
    pendiente: {
      ...p,
      rival: {
        ...p.rival,
        refuerzosPlazo: 0,
        asaltos: [{ ...asalto, units: [{ unitId, rank: 1, sentencia: false }] }],
      },
      asaltos: 1,
      ajustesRival: [p.ajustesRival[0] ?? []],
    },
  };
}

/** Juega con playBattle la batalla de un despliegue y la resuelve; null si no se puede. */
function jugarYResolver(run: RunState): RunState | null {
  const ctx = sendaCtx();
  const desplegada = desplegarTodas(run);
  const { state, events } = playBattle(ctx, battleSetup(ctx, desplegada));
  const r = resolveBattle(ctx, desplegada, { state, events });
  return r.ok ? r.run : null;
}

/**
 * Botín de élite con la opción «Trofeo» (ESP-012 §4.4, regla 13): el rival se reduce a una unidad que lleva alguna
 * enseñanza de rival de uno de los `tipos`. `preparar` ajusta la senda antes de marchar (por ejemplo, sin huecos de
 * acción). Se prueban semillas a partir de SEMILLA.
 */
export function enBotinConTrofeo(
  preparar: (run: RunState) => RunState = (r) => r,
  tipos: readonly string[] = ["arma", "hechizo", "apoyo"],
): RunState {
  const ctx = sendaCtx();
  const deTipo = (id: string) =>
    tipos.includes(ctx.config.rivales.ensenables.find((e) => e.id === id)?.tipo ?? "");
  // Ola 7 (DEC-125): con el presupuesto de la senda larga, las élites del primer acto casi nunca llevan una unidad con
  // enseñanza de arma o hechizo; si el rival sorteado no la lleva, se pone la primera del catálogo de rivales que sí.
  const portadora = Object.keys(rivalCatalog(ctx).units)
    .sort()
    .find((id) => ensenablesDe(id).some(deTipo));
  for (let seed = SEMILLA; seed < SEMILLA + 300; seed++) {
    const marchada = marchar(preparar(conPrimeraParada("elite", nueva(seed))));
    const despliegue =
      rivalDebil(marchada, (id) => ensenablesDe(id).some(deTipo)) ??
      (portadora ? rivalDebil(marchada, () => true, portadora) : null);
    if (!despliegue) continue;
    const r = jugarYResolver(despliegue);
    const trofeo =
      r?.pendiente?.fase === "botin" ? r.pendiente.opciones.find((o) => o.id === "trofeo") : null;
    const ef = trofeo?.efectos.find((e) => e.kind === "ensenanza");
    if (r && ef?.kind === "ensenanza" && deTipo(ef.id)) return r;
  }
  throw new Error("ninguna élite deja un trofeo");
}

/** Botín de élite sin trofeo: el rival se reduce a una unidad que no lleva ninguna enseñanza de rival. */
export function enBotinSinTrofeo(): RunState {
  for (let seed = SEMILLA; seed < SEMILLA + 300; seed++) {
    const despliegue = rivalDebil(
      marchar(conPrimeraParada("elite", nueva(seed))),
      (id) => ensenablesDe(id).length === 0,
    );
    if (!despliegue) continue;
    const r = jugarYResolver(despliegue);
    if (r?.pendiente?.fase === "botin") return r;
  }
  throw new Error("ninguna élite sin enseñanzas de rival");
}

/** Todas las unidades con el máximo de acciones (`ensenanzas.accionesMax`), aprendiendo la primera arma del catálogo. */
export function sinHuecosDeAccion(run: RunState): RunState {
  const ctx = sendaCtx();
  const max = ctx.config.ensenanzas.accionesMax;
  const arma = Object.keys(ctx.catalog.weapons)[0] ?? "";
  return {
    ...run,
    compania: run.compania.map((u) => {
      const tiene =
        (ctx.catalog.units[u.unitId]?.actions.length ?? 0) +
        u.ensenanzas.filter((e) => e.tipo !== "apoyo").length;
      const faltan = Math.max(0, max - tiene);
      return {
        ...u,
        ensenanzas: [
          ...u.ensenanzas,
          ...Array.from({ length: faltan }, () => ({ tipo: "arma" as const, id: arma })),
        ],
      };
    }),
  };
}

/**
 * Senda ante un mercado del acto `ensenanzaDeRival.actoMercado` con `vistas` en `ensenanzasVistas`: una de sus ofertas
 * de enseñanza es de rival (ESP-012 §4.4, regla 13). Provisiones de sobra para comprarla.
 */
export function enMercadoDeRival(vistas: readonly string[]): {
  readonly run: RunState;
  readonly articuloId: string;
} {
  const ctx = sendaCtx();
  const acto = ctx.config.rivales.ensenanzaDeRival.actoMercado;
  for (let seed = SEMILLA; seed < SEMILLA + 300; seed++) {
    const inicio = nueva(seed);
    // Tras el jefe del acto anterior, las paradas elegibles son las de entrada del acto `acto`.
    const jefe = Object.values(inicio.paradas).find(
      (p) => p.tipo === "jefe" && p.acto === acto - 1,
    );
    const base: RunState = {
      ...inicio,
      ensenanzasVistas: vistas,
      visitadas: jefe ? [jefe.id] : inicio.visitadas,
    };
    const run = marchar(conPrimeraParada("mercado", base));
    const p = run.pendiente;
    if (p?.fase !== "mercado") continue;
    const a = p.articulos.find((x) => x.ensenanza && vistas.includes(x.ensenanza.id));
    if (!a) continue;
    const caro = Math.max(...p.articulos.map((x) => x.coste.provisiones));
    return { run: { ...run, provisiones: Math.max(run.provisiones, caro) }, articuloId: a.id };
  }
  throw new Error("ningún mercado ofrece una enseñanza de rival");
}

/**
 * Mapa ante el jefe final: tras el jefe del penúltimo acto, la primera parada de entrada del último acto convertida
 * en jefe (las paradas son datos planos; el acto de una parada decide si es el jefe final).
 */
export function anteJefeFinal(base: RunState = nueva()): RunState {
  const ctx = sendaCtx();
  const ultimo = ctx.config.actos.length;
  const previo = Object.values(base.paradas).find(
    (p) => p.tipo === "jefe" && p.acto === ultimo - 1,
  );
  return conPrimeraParada("jefe", { ...base, visitadas: previo ? [previo.id] : base.visitadas });
}

/**
 * Batalla contra el jefe final ya ganada en su registro (para que el cliente la retome, la resuelva y llegue al fin):
 * el rival se reduce a una unidad débil. `clasico` elige el modo.
 */
export function jefeFinalGanado(clasico: boolean): {
  readonly run: RunState;
  readonly registro: string;
} {
  return batallaTerminada(
    (r) => r.ganada,
    (r) => rivalDebil(r) ?? r,
    (seed) => anteJefeFinal(enModo(clasico, seed)),
  );
}
