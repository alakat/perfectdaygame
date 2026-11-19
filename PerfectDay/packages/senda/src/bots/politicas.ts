/**
 * Jugadores automáticos de La Senda (ESP-009 §6, BRIEF-S §4): políticas deterministas que eligen una acción entre
 * las legales. Deciden también el reloj de la senda: cuándo descansar y con qué luz llegar a cada batalla.
 * DEC-055 (reloj), DEC-059 (luz), DEC-060 (descansos de pago).
 */
import type { Efecto, Luz, TipoDescanso } from "@perfectday/content";
import { unitAffinity, unitMaxPv } from "../attrs";
import { deadline, effectiveConfig, inVigil, slotAt } from "../clock";
import { mulberry32, subSeed } from "../rng";
import { arrivals, restOptions } from "../run";
import type {
  OpcionDescanso,
  OpcionPendiente,
  RunAction,
  RunState,
  RunUnit,
  SendaCtx,
} from "../types";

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

/** Umbral de la política «codicioso»: vendas del botín por debajo de esta fracción de los PV de la compañía (R3). */
export const CODICIOSO = { vendas: 0.5 } as const;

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

/**
 * Valor de una enseñanza para cada luz (R3): +1 en las luces en las que una enseñanza de luz mejora a su base y −1 en
 * las que la empeora; 0 en las demás y en las enseñanzas que no son de luz. Mejora: más fuerza o alcance, menos PM
 * (`pmFactor` < 1), más efecto o más modificadores (factor > 1). Si una luz mezclara mejoras y empeoras, manda el
 * signo de la suma. DEC-059.
 */
export function ensenanzaLuz(
  ctx: SendaCtx,
  run: RunState,
  id: string,
): Readonly<Record<Luz, number>> {
  const def = effectiveConfig(ctx, run.ascension).ensenanzas.deLuz.find((d) => d.id === id);
  const valor = (luz: Luz): number => {
    const a = def?.porLuz[luz];
    if (!a) return 0;
    const signos = [
      Math.sign(a.fuerza ?? 0),
      Math.sign(a.alcance ?? 0),
      Math.sign(1 - (a.pmFactor ?? 1)),
      Math.sign((a.efectoFactor ?? 1) - 1),
      Math.sign((a.modificadoresFactor ?? 1) - 1),
    ];
    return Math.sign(signos.reduce((s, x) => s + x, 0));
  };
  return { dia: valor("dia"), crepusculo: valor("crepusculo"), noche: valor("noche") };
}

/**
 * Valor de una luz para la compañía: suma de los `delta` de afinidad que esa luz da a sus unidades, más ±1 por cada
 * enseñanza de luz que mejora o empeora con ella (R3, `ensenanzaLuz`).
 */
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
    for (const e of u.ensenanzas) total += ensenanzaLuz(ctx, run, e.id)[luz];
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
  // R3: acepta la enseñanza del botín, para la unidad con más galones que pueda aprenderla.
  const ensenanza = opciones.find((a) => tiene(a, "ensenanza"));
  if (ensenanza) {
    return masGalones(
      run,
      opciones.filter((a) => a.opcionId === ensenanza.opcionId),
    ) as RunAction;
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

// ── Senda completa (R2): opciones con unidad, encuentros, campamento y mercado ─────────────────────

/** Efectos de una opción, con los de dentro de un `azar` (sus dos ramas). */
export function efectosPlanos(efectos: readonly Efecto[]): readonly Efecto[] {
  return efectos.flatMap((e) => (e.kind === "azar" ? [e, ...e.si, ...e.no] : [e]));
}

/** Galones que le faltan a una unidad para su rango siguiente (Infinity si no puede ascender más). */
function galonesQueFaltan(ctx: SendaCtx, run: RunState, key: string | undefined): number {
  const u = run.compania.find((x) => x.key === key);
  const umbral = u
    ? effectiveConfig(ctx, run.ascension).galones.umbrales[String(u.rank + 1)]
    : undefined;
  return u && umbral !== undefined ? umbral - u.galones : Infinity;
}

/** Galones de la unidad de una acción (−1 si no tiene unidad). */
const galonesDe = (run: RunState, a: { readonly unidad?: string }): number =>
  run.compania.find((u) => u.key === a.unidad)?.galones ?? -1;

/** Acción con la unidad de más galones (en empate, la primera): destinataria de una enseñanza (R3). */
function masGalones<A extends { readonly unidad?: string }>(
  run: RunState,
  acciones: readonly A[],
): A | undefined {
  return acciones.reduce<A | undefined>(
    (m, a) => (m === undefined || galonesDe(run, a) > galonesDe(run, m) ? a : m),
    undefined,
  );
}

/**
 * Unidad para una opción que la pide (efectos `a: "elegida"` y enseñanzas), entre las acciones legales de esa opción:
 * galones a la que le falten menos para ascender; una enseñanza a la de más galones que pueda aprenderla (las
 * acciones legales ya excluyen a las que no pueden); curar a la más herida; herir a la más sana; en lo demás, la
 * primera.
 */
function conUnidad<A extends RunAction & { unidad?: string }>(
  ctx: SendaCtx,
  run: RunState,
  acciones: readonly A[],
  efectos: readonly Efecto[],
): A | undefined {
  const fr = (a: A) => {
    const u = run.compania.find((x) => x.key === a.unidad);
    return u ? fraccionPv(ctx, run, u) : 1;
  };
  const elegida = efectos.filter((e) => "a" in e && e.a === "elegida").map((e) => e.kind);
  const mejor = (peso: (a: A) => number) =>
    acciones.reduce<A | undefined>(
      (m, a) => (m === undefined || peso(a) < peso(m) ? a : m),
      undefined,
    );
  if (elegida.includes("galones")) return mejor((a) => galonesQueFaltan(ctx, run, a.unidad));
  if (efectosPlanos(efectos).some((e) => e.kind === "ensenanza")) return masGalones(run, acciones);
  if (elegida.includes("curar")) return mejor(fr);
  if (elegida.includes("herir")) return mejor((a) => -fr(a));
  return acciones[0];
}

/** Acción legal de una opción de encrucijada o de mal encuentro (con su unidad si la pide). */
function accionDeOpcion(
  ctx: SendaCtx,
  run: RunState,
  legales: readonly RunAction[],
  o: OpcionPendiente,
): RunAction | undefined {
  const acciones = deTipo(legales, "elegirOpcion").filter((a) => a.opcionId === o.id);
  return conUnidad(ctx, run, acciones, o.efectos);
}

/** Opciones disponibles de la encrucijada o del mal encuentro en curso, en su orden. */
function opcionesDisponibles(run: RunState): readonly OpcionPendiente[] {
  const p = run.pendiente;
  if (p?.fase !== "encrucijada" && p?.fase !== "malEncuentro") return [];
  return p.opciones.filter((o) => o.disponible);
}

/** Primera opción disponible que cumple `filtro` y tiene acción legal; si no hay, la primera disponible. */
function primeraOpcion(
  ctx: SendaCtx,
  run: RunState,
  legales: readonly RunAction[],
  filtro: (o: OpcionPendiente) => boolean,
): RunAction {
  const opciones = opcionesDisponibles(run);
  for (const o of [...opciones.filter(filtro), ...opciones]) {
    const a = accionDeOpcion(ctx, run, legales, o);
    if (a) return a;
  }
  return primeraLegal(legales);
}

/** Efectos que `cauto` evita en una encrucijada: herir, poner cicatriz, aflicción o maldición, y el azar. */
const arriesgada = (e: Efecto): boolean =>
  e.kind === "herir" ||
  e.kind === "azar" ||
  ((e.kind === "cicatriz" || e.kind === "afliccion" || e.kind === "maldicion") &&
    e.accion === "poner");

/** Compras ya hechas de un artículo en el mercado en curso. */
function comprasAqui(run: RunState, articuloId: string): number {
  const p = run.pendiente;
  if (p?.fase !== "mercado") return 0;
  return run.cronica.filter(
    (e) => e.tipo === "compra" && e.paradaId === p.paradaId && e.articuloId === articuloId,
  ).length;
}

function mercadoCauto(ctx: SendaCtx, run: RunState, legales: readonly RunAction[]): RunAction {
  const compras = deTipo(legales, "comprar");
  const salir = legales.find((a) => a.type === "salirDelMercado");
  const malheridas = compras.filter((a) => {
    const u = run.compania.find((x) => x.key === a.unidad);
    return a.articuloId === "curar" && u !== undefined && malherida(ctx, run, u);
  });
  const curar = conUnidad(ctx, run, malheridas, [{ kind: "curar", fraccion: 1, a: "elegida" }]);
  if (curar) return curar;
  for (const articuloId of ["quitarMaldicion", "quitarAfliccion", "quitarCicatriz"]) {
    if (comprasAqui(run, articuloId) > 0) continue;
    const a = compras.find((x) => x.articuloId === articuloId);
    if (a) return a;
  }
  return salir ?? primeraLegal(legales);
}

function campamentoCauto(ctx: SendaCtx, run: RunState, legales: readonly RunAction[]): RunAction {
  const p = run.pendiente;
  const seguir = deTipo(legales, "campamento").find((a) => a.accion === "seguir");
  if (p?.fase !== "campamento") return seguir ?? primeraLegal(legales);
  const conAfliccion = run.compania.some((u) => u.aflicciones.length > 0);
  if (pvCompania(ctx, run) < CAUTO.descansoLargo || inVigil(ctx, run) || conAfliccion) {
    const largo = descansoLargo(
      p.descansos.filter((d) => d.disponible),
      lucesDe(ctx, run)?.propia ?? null,
    );
    const a = largo
      ? deTipo(legales, "campamento").find((x) => x.accion === largo.descanso)
      : undefined;
    if (a) return a;
  }
  return seguir ?? primeraLegal(legales);
}

// ── codicioso (R2) ──────────────────────────────────────────────────────────────────────────────

function mapaCodicioso(ctx: SendaCtx, run: RunState, legales: readonly RunAction[]): RunAction {
  const descansos = deTipo(legales, "descansar");
  if (descansos.length > 0 && inVigil(ctx, run)) {
    const opciones = restOptions(ctx, run).filter((o) => o.disponible);
    const largo = descansoLargo(opciones, lucesDe(ctx, run)?.propia ?? null);
    const a = largo ? descansos.find((x) => x.descanso === largo.descanso) : undefined;
    if (a) return a;
  }
  const paradas = deTipo(legales, "elegirParada");
  const de = (tipo: string) => paradas.find((a) => run.paradas[a.paradaId]?.tipo === tipo);
  return de("elite") ?? de("mercado") ?? paradas[0] ?? primeraLegal(legales);
}

function desplegarCodicioso(
  ctx: SendaCtx,
  run: RunState,
  legales: readonly RunAction[],
): RunAction {
  const p = run.pendiente;
  const max =
    p?.fase === "despliegue"
      ? p.maximo
      : effectiveConfig(ctx, run.ascension).compania.despliegueMax;
  const elegidas = [...run.compania]
    .sort((a, b) => b.galones - a.galones || keyNum(a.key) - keyNum(b.key))
    .slice(0, max);
  const keys = new Set(elegidas.map((u) => u.key));
  return (
    deTipo(legales, "desplegar").find(
      (a) => a.unidades.length === keys.size && a.unidades.every((k) => keys.has(k)),
    ) ?? primeraLegal(legales)
  );
}

/**
 * Botín de «codicioso» (R3, pendiente de R2 sobre el galón al 100 %): pacto; si no, reliquia o enseñanza; si no, la
 * que más le rinde ahora: vendas si los PV de la compañía están por debajo de CODICIOSO.vendas, galón si con él
 * asciende alguna unidad, y si no, provisiones para el mercado; en último caso, el galón y la primera.
 */
function botinCodicioso(ctx: SendaCtx, run: RunState, legales: readonly RunAction[]): RunAction {
  const p = run.pendiente;
  if (p?.fase !== "botin") return primeraLegal(legales);
  const acciones = deTipo(legales, "elegirBotin");
  const de = (o: OpcionPendiente) =>
    conUnidad(
      ctx,
      run,
      acciones.filter((x) => x.opcionId === o.id),
      o.efectos,
    );
  const disponibles = p.opciones.filter((o) => o.disponible && de(o) !== undefined);
  const con = (o: OpcionPendiente, kinds: readonly string[]) =>
    o.efectos.some((e) => kinds.includes(e.kind));
  /** Acción de galón con la que asciende una unidad que aún no tiene ascenso pendiente. */
  const asciende = (o: OpcionPendiente): RunAction | undefined => {
    const cantidad = o.efectos.reduce((n, e) => (e.kind === "galones" ? n + e.cantidad : n), 0);
    return acciones.find((a) => {
      if (a.opcionId !== o.id) return false;
      const f = galonesQueFaltan(ctx, run, a.unidad);
      return f > 0 && f <= cantidad;
    });
  };
  const herida = pvCompania(ctx, run) < CODICIOSO.vendas;
  const orden: readonly ((o: OpcionPendiente) => boolean)[] = [
    (o) => con(o, ["pacto"]),
    (o) => con(o, ["reliquia", "ensenanza"]),
    (o) => herida && con(o, ["curar"]),
    (o) => con(o, ["galones"]) && asciende(o) !== undefined,
    (o) => con(o, ["provisiones"]),
    (o) => con(o, ["galones"]),
  ];
  for (const regla of orden) {
    const o = disponibles.find(regla);
    const a = o ? (asciende(o) ?? de(o)) : undefined;
    if (a) return a;
  }
  return acciones[0] ?? primeraLegal(legales);
}

function mercadoCodicioso(run: RunState, legales: readonly RunAction[]): RunAction {
  const p = run.pendiente;
  const salir = legales.find((a) => a.type === "salirDelMercado");
  if (p?.fase !== "mercado") return salir ?? primeraLegal(legales);
  const compras = deTipo(legales, "comprar");
  let mejor: Accion<"comprar"> | undefined;
  let precio = -Infinity;
  for (const a of compras) {
    const art = p.articulos.find((x) => x.id === a.articuloId);
    if (!art || !["recluta", "reliquia", "ensenanza"].includes(art.tipo)) continue;
    if (art.coste.provisiones > precio) [precio, mejor] = [art.coste.provisiones, a];
  }
  // Una enseñanza, para la unidad con más galones que pueda aprenderla (R3).
  if (mejor?.unidad !== undefined) {
    const id = mejor.articuloId;
    return masGalones(
      run,
      compras.filter((a) => a.articuloId === id),
    ) as RunAction;
  }
  return mejor ?? salir ?? primeraLegal(legales);
}

function campamentoCodicioso(run: RunState, legales: readonly RunAction[]): RunAction {
  const acciones = deTipo(legales, "campamento");
  const galones = (a: Accion<"campamento">) =>
    run.compania.find((u) => u.key === a.unidad)?.galones ?? -1;
  const entrenar = acciones
    .filter((a) => a.accion === "entrenar")
    .reduce<Accion<"campamento"> | undefined>(
      (m, a) => (m === undefined || galones(a) > galones(m) ? a : m),
      undefined,
    );
  return entrenar ?? acciones.find((a) => a.accion === "seguir") ?? primeraLegal(legales);
}

/** Opciones que dan reliquia, recluta o galones (también dentro de un `azar`). */
const daAlgo = (o: OpcionPendiente): boolean =>
  efectosPlanos(o.efectos).some((e) => ["reliquia", "reclutar", "galones"].includes(e.kind));
const sinCoste = (o: OpcionPendiente): boolean => o.coste.provisiones === 0;

/** `codicioso` (R2): busca élites y reliquias, acepta los pactos, marcha a cualquier hora y solo acampa en vigilia. */
export const codicioso: Politica = (ctx, run, legales) => {
  switch (run.fase) {
    case "mapa":
      return mapaCodicioso(ctx, run, legales);
    case "malEncuentro":
      return primeraOpcion(ctx, run, legales, sinCoste);
    case "despliegue":
      return desplegarCodicioso(ctx, run, legales);
    case "botin":
      return botinCodicioso(ctx, run, legales);
    case "ascenso":
      return deTipo(legales, "asignarAscenso")[0] ?? primeraLegal(legales);
    case "campamento":
      return campamentoCodicioso(run, legales);
    case "mercado":
      return mercadoCodicioso(run, legales);
    case "encrucijada":
      return primeraOpcion(ctx, run, legales, daAlgo);
    default:
      return primeraLegal(legales);
  }
};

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
    case "malEncuentro":
      return primeraOpcion(ctx, run, legales, (o) => o.coste.provisiones > 0);
    case "campamento":
      return campamentoCauto(ctx, run, legales);
    case "mercado":
      return mercadoCauto(ctx, run, legales);
    case "encrucijada":
      return primeraOpcion(ctx, run, legales, (o) => sinCoste(o) && !o.efectos.some(arriesgada));
    default:
      return primeraLegal(legales);
  }
};

/** Políticas por nombre. */
export const POLITICAS: Readonly<Record<string, Politica>> = { aleatorio, cauto, codicioso };
