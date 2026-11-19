/**
 * Jugadores automáticos de La Senda (ESP-009 §6, BRIEF-S §4): políticas deterministas que eligen una acción entre
 * las legales. Deciden también el reloj de la senda: cuándo descansar y con qué luz llegar a cada batalla.
 * DEC-055 (reloj), DEC-059 (luz), DEC-060 (descansos de pago).
 */
import type { Luz, TipoDescanso } from "@perfectday/content";
import { unitAffinity, unitMaxPv } from "../attrs";
import { deadline, effectiveConfig, inVigil, slotAt } from "../clock";
import { mulberry32, subSeed } from "../rng";
import { arrivals, restOptions } from "../run";
import type { OpcionDescanso, RunAction, RunState, RunUnit, SendaCtx } from "../types";

/** Una política elige una acción entre `legales` (las de `legalActions`, `abandonar` incluida). */
export type Politica = (ctx: SendaCtx, run: RunState, legales: readonly RunAction[]) => RunAction;

/** Orden de las luces para los empates (BRIEF-S §4). */
export const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];

/** Umbrales de la política «cauto» (fracción de los PV de la compañía). Son reglas del jugador automático, no balance. */
export const CAUTO = {
  descansoLargo: 0.5,
  alto: 0.7,
  vendas: 0.6,
  campamento: 0.5,
} as const;

/** Compras tras las que `aleatorio` sale del mercado (R2). */
const ALEATORIO_COMPRAS_MAX = 3;

type Accion<T extends RunAction["type"]> = Extract<RunAction, { type: T }>;
const deTipo = <T extends RunAction["type"]>(legales: readonly RunAction[], type: T): Accion<T>[] =>
  legales.filter((a): a is Accion<T> => a.type === type);

/** Acciones entre las que elige una política: `abandonar` no se elige nunca. */
export const sinAbandonar = (legales: readonly RunAction[]): readonly RunAction[] =>
  legales.filter((a) => a.type !== "abandonar");

/** Primera acción legal que no sea `abandonar` (fase o acción desconocidas); si no hay ninguna, abandonar. */
export function primeraLegal(legales: readonly RunAction[]): RunAction {
  return sinAbandonar(legales)[0] ?? legales[0] ?? { type: "abandonar" };
}

const keyNum = (key: string): number => Number(key.slice(1));

/** PV de la compañía: suma de PV entre la suma de PV máximos (1 si la compañía está vacía). */
export function pvCompania(ctx: SendaCtx, run: RunState): number {
  let pv = 0;
  let max = 0;
  for (const u of run.compania) {
    pv += u.pv;
    max += unitMaxPv(ctx, run, u.key);
  }
  return max > 0 ? pv / max : 1;
}

/** Fracción de sus PV máximos que conserva una unidad. */
const fraccionPv = (ctx: SendaCtx, run: RunState, u: RunUnit): number => {
  const max = unitMaxPv(ctx, run, u.key);
  return max > 0 ? u.pv / max : 1;
};

/** Malherida: por debajo de `caidas.umbralMalherida` de sus PV máximos. */
export function malherida(ctx: SendaCtx, run: RunState, u: RunUnit): boolean {
  const config = effectiveConfig(ctx, run.ascension);
  return u.pv < config.caidas.umbralMalherida * unitMaxPv(ctx, run, u.key);
}

/** Valor de una luz para la compañía: suma de los `delta` de afinidad que esa luz da a sus unidades. */
export function valorDeLuz(ctx: SendaCtx, run: RunState, luz: Luz): number {
  const reglas = effectiveConfig(ctx, run.ascension).luz.reglas;
  let total = 0;
  for (const u of run.compania) {
    const def = unitAffinity(ctx, u.unitId);
    for (const r of reglas[def.afinidad]) {
      if (r.luz !== luz) continue;
      if (r.attr === "propio" && def.attr === null) continue;
      total += r.delta;
    }
  }
  return total;
}

/**
 * Luz propia y luz contraria de una compañía: las de valor máximo y mínimo; en empate gana la primera en el orden
 * "dia", "crepusculo", "noche". null si el valor es igual con las tres luces.
 */
export function lucesDe(
  ctx: SendaCtx,
  run: RunState,
): { readonly propia: Luz; readonly contraria: Luz; readonly diferencia: number } | null {
  let propia: Luz = "dia";
  let contraria: Luz = "dia";
  let max = -Infinity;
  let min = Infinity;
  for (const luz of LUCES) {
    const v = valorDeLuz(ctx, run, luz);
    if (v > max) [max, propia] = [v, luz];
    if (v < min) [min, contraria] = [v, luz];
  }
  return max === min ? null : { propia, contraria, diferencia: max - min };
}

/**
 * Descanso largo: `acamparAlba` si la luz propia es "dia" o no hay luz propia; `acamparOcaso` si es "noche" o
 * "crepusculo". Si esa acampada vale como un alto se usa la otra; si las dos son cortas, el alto.
 */
export function descansoLargo(
  opciones: readonly OpcionDescanso[],
  propia: Luz | null,
): OpcionDescanso | undefined {
  const pref: TipoDescanso =
    propia === "noche" || propia === "crepusculo" ? "acamparOcaso" : "acamparAlba";
  const otra: TipoDescanso = pref === "acamparAlba" ? "acamparOcaso" : "acamparAlba";
  for (const d of [pref, otra]) {
    const o = opciones.find((x) => x.descanso === d);
    if (o && !o.comoAlto) return o;
  }
  return opciones.find((x) => x.descanso === "alto");
}

/** Descanso que haría `cauto` ahora en el mapa, o null si marcha sin descansar. */
export function descansoCauto(ctx: SendaCtx, run: RunState): TipoDescanso | null {
  const config = effectiveConfig(ctx, run.ascension);
  const opciones = restOptions(ctx, run).filter((o) => o.disponible);
  if (opciones.length === 0) return null;
  const alto = opciones.find((o) => o.descanso === "alto");
  const altoPagable = alto?.pagado === true;
  const pv = pvCompania(ctx, run);
  const propia = lucesDe(ctx, run)?.propia ?? null;
  const nocheAjena = slotAt(config, run.reloj) === "noche" && propia !== "noche";
  if (inVigil(ctx, run) || pv < CAUTO.descansoLargo || nocheAjena) {
    const largo = descansoLargo(opciones, propia);
    if (largo) {
      const plazo = deadline(ctx, run);
      if (run.reloj <= plazo && largo.hasta > plazo) return altoPagable ? "alto" : null;
      return largo.descanso;
    }
  }
  return pv < CAUTO.alto && altoPagable ? "alto" : null;
}

const TIPOS_COMBATE = new Set(["batalla", "elite", "jefe"]);

function paradaCauto(ctx: SendaCtx, run: RunState, legales: readonly RunAction[]): RunAction {
  const paradas = deTipo(legales, "elegirParada");
  const primera = paradas[0];
  if (!primera) return primeraLegal(legales);
  const tipo = (a: Accion<"elegirParada">) => run.paradas[a.paradaId]?.tipo;
  if (pvCompania(ctx, run) < CAUTO.campamento) {
    const c = paradas.find((a) => tipo(a) === "campamento");
    if (c) return c;
  }
  const hayMalherida = run.compania.some((u) => malherida(ctx, run, u));
  const llegadas = arrivals(ctx, run);
  let mejor: Accion<"elegirParada"> | undefined;
  let valor = -Infinity;
  for (const a of paradas) {
    const t = tipo(a);
    if (t === undefined || !TIPOS_COMBATE.has(t)) continue;
    if (hayMalherida && t === "elite") continue;
    const llegada = llegadas.find((l) => l.paradaId === a.paradaId);
    if (!llegada) continue;
    const v = valorDeLuz(ctx, run, llegada.luz);
    if (v > valor) [valor, mejor] = [v, a];
  }
  return mejor ?? primera;
}

function desplegarCauto(ctx: SendaCtx, run: RunState, legales: readonly RunAction[]): RunAction {
  const p = run.pendiente;
  const config = effectiveConfig(ctx, run.ascension);
  const max = p?.fase === "despliegue" ? p.maximo : config.compania.despliegueMax;
  const esMal = (u: RunUnit) =>
    p?.fase === "despliegue" ? p.malheridas.includes(u.key) : malherida(ctx, run, u);
  const orden = (a: RunUnit, b: RunUnit) =>
    fraccionPv(ctx, run, b) - fraccionPv(ctx, run, a) || keyNum(a.key) - keyNum(b.key);
  const sanas = run.compania.filter((u) => !esMal(u)).sort(orden);
  let elegidas = sanas.slice(0, max);
  if (elegidas.length < 2) {
    const mal = run.compania.filter(esMal).sort(orden);
    elegidas = [...elegidas, ...mal].slice(0, Math.min(3, max));
  }
  const keys = new Set(elegidas.map((u) => u.key));
  const accion = deTipo(legales, "desplegar").find(
    (a) => a.unidades.length === keys.size && a.unidades.every((k) => keys.has(k)),
  );
  return accion ?? primeraLegal(legales);
}

function botinCauto(ctx: SendaCtx, run: RunState, legales: readonly RunAction[]): RunAction {
  const p = run.pendiente;
  if (p?.fase !== "botin") return primeraLegal(legales);
  const config = effectiveConfig(ctx, run.ascension);
  const tiene = (a: Accion<"elegirBotin">, kind: string) =>
    p.opciones.find((o) => o.id === a.opcionId)?.efectos.some((e) => e.kind === kind) === true;
  // Nunca un pacto.
  const opciones = deTipo(legales, "elegirBotin").filter((a) => !tiene(a, "pacto"));
  if (pvCompania(ctx, run) < CAUTO.vendas) {
    const vendas = opciones.find((a) => tiene(a, "curar"));
    if (vendas) return vendas;
  }
  const faltan = (key: string | undefined) => {
    const u = run.compania.find((x) => x.key === key);
    const umbral = u ? config.galones.umbrales[String(u.rank + 1)] : undefined;
    return u && umbral !== undefined ? umbral - u.galones : Infinity;
  };
  let galon: Accion<"elegirBotin"> | undefined;
  for (const a of opciones) {
    if (!tiene(a, "galones") || !Number.isFinite(faltan(a.unidad))) continue;
    if (!galon || faltan(a.unidad) < faltan(galon.unidad)) galon = a;
  }
  if (galon) return galon;
  return opciones.find((a) => tiene(a, "reliquia")) ?? opciones[0] ?? primeraLegal(legales);
}

/** `aleatorio`: al azar entre las acciones legales (descansos incluidos), con su propia subsemilla. */
export const aleatorio: Politica = (_ctx, run, legales) => {
  let opciones = sinAbandonar(legales);
  if (run.fase === "mercado") {
    const parada = run.visitadas[run.visitadas.length - 1];
    const compras = run.cronica.filter((e) => e.tipo === "compra" && e.paradaId === parada).length;
    const salir = opciones.find((a) => a.type === "salirDelMercado");
    if (salir && compras >= ALEATORIO_COMPRAS_MAX) opciones = [salir];
  }
  if (opciones.length === 0) return primeraLegal(legales);
  const rand = mulberry32(subSeed(run.seed, "bot", "aleatorio", run.cronica.length));
  return opciones[Math.floor(rand() * opciones.length) % opciones.length] ?? primeraLegal(legales);
};

/** `cauto`: descansa cuando lo necesita, llega con su luz, despliega a las más sanas y se cura en el botín. */
export const cauto: Politica = (ctx, run, legales) => {
  switch (run.fase) {
    case "mapa": {
      const descansos = deTipo(legales, "descansar");
      if (descansos.length > 0) {
        const d = descansoCauto(ctx, run);
        const a = d ? descansos.find((x) => x.descanso === d) : undefined;
        if (a) return a;
      }
      return paradaCauto(ctx, run, legales);
    }
    case "despliegue":
      return desplegarCauto(ctx, run, legales);
    case "botin":
      return botinCauto(ctx, run, legales);
    case "ascenso":
      return deTipo(legales, "asignarAscenso")[0] ?? primeraLegal(legales);
    default:
      return primeraLegal(legales);
  }
};

/** Políticas por nombre. `codicioso` llega en R2. */
export const POLITICAS: Readonly<Record<string, Politica>> = { aleatorio, cauto };
