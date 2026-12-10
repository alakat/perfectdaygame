/**
 * Generador del mapa de la senda (ESP-008 §5.1 y §5.2, ESP-009 §4.6 «Mapa de la senda»): actos de `etapas` etapas
 * con 2 o 3 paradas, caminos solo entre paradas contiguas y los tramos de cada marcha (DEC-065). Las seis reglas del
 * generador mandan sobre los pesos: si el sorteo no las cumple, el generador las impone. DEC-058.
 */
import type { SendaConfig, TipoParada } from "@perfectday/content";
import { pick, pickWeightedIndex, rngFor } from "./rng";
import type { Parada } from "./types";

type TipoEtapa = Exclude<TipoParada, "jefe">;
const TIPOS: readonly TipoEtapa[] = ["batalla", "elite", "encrucijada", "campamento", "mercado"];
const combate = (t: TipoParada): boolean => t === "batalla" || t === "elite" || t === "jefe";

/**
 * Conjuntos de caminos válidos entre una etapa de `n` paradas y la siguiente de `m`: cada parada va a 1 o 2
 * paradas contiguas, toda parada de destino tiene al menos un camino de llegada y los caminos no se cruzan.
 */
function edgeSets(n: number, m: number): number[][][] {
  const intervals: number[][] = [];
  for (let l = 0; l < m; l++) {
    intervals.push([l]);
    if (l + 1 < m) intervals.push([l, l + 1]);
  }
  const out: number[][][] = [];
  const rec = (i: number, acc: number[][]) => {
    if (i === n) {
      const cubiertas = new Set(acc.flat());
      if (cubiertas.size === m) out.push(acc);
      return;
    }
    for (const iv of intervals) {
      const prev = acc[i - 1];
      if (prev && Math.max(...prev) > Math.min(...iv)) continue; // sin cruces
      rec(i + 1, [...acc, iv]);
    }
  };
  rec(0, []);
  return out;
}

/** Mínimo de paradas de combate (antes del jefe) en los caminos que salen de cada parada, por etapa. */
function minCombats(tipos: TipoEtapa[][], edges: number[][][]): number {
  const E = tipos.length;
  let next: number[] = (tipos[E - 1] ?? []).map((t) => (combate(t) ? 1 : 0));
  for (let e = E - 2; e >= 0; e--) {
    next = (tipos[e] ?? []).map(
      (t, i) => (combate(t) ? 1 : 0) + Math.min(...(edges[e]?.[i] ?? [0]).map((j) => next[j] ?? 0)),
    );
  }
  return Math.min(...next);
}

const servicio = (t: TipoParada | undefined): boolean => t === "mercado" || t === "campamento";

/**
 * Regla 6 (ESP-010 §6.2, N2-11): todo camino de un acto pasa por un mercado o un campamento antes de la cuarta
 * etapa. Con la primera etapa de batallas, son las etapas 2 y 3: una parada de la etapa 2 que no es de servicio y
 * lleva a alguna de la etapa 3 que tampoco lo es pasa a ser mercado o campamento (según sus pesos), y sus destinos
 * que no son de combate pasan a batalla (así la regla 4 se sigue cumpliendo). Solo con 4 etapas o más.
 */
function imposeService(
  t: TipoEtapa[][],
  edges: number[][][],
  rand: () => number,
  pesoMercado: number,
  pesoCampamento: number,
): void {
  if (t.length < 4) return;
  const e2 = t[1] as TipoEtapa[];
  const e3 = t[2] as TipoEtapa[];
  for (let cambio = true; cambio;) {
    cambio = false;
    e2.forEach((tipo, i) => {
      const dest = edges[1]?.[i] ?? [];
      if (servicio(tipo) || dest.every((j) => servicio(e3[j]))) return;
      const total = pesoMercado + pesoCampamento;
      // Sin pesos, campamento (como la regla 2).
      e2[i] = total <= 0 || rand() * total < pesoCampamento ? "campamento" : "mercado";
      for (const j of dest) if (!combate(e3[j] ?? "batalla")) e3[j] = "batalla";
      cambio = true;
    });
  }
}

/** Impone las reglas del generador sobre un sorteo de tipos (ESP-008 §5.2; regla 6, ESP-010 §6.2). */
function imposeRules(
  tipos: TipoEtapa[][],
  edges: number[][][],
  rand: () => number,
  pesos: Readonly<Record<TipoEtapa, number>>,
): TipoEtapa[][] {
  const E = tipos.length;
  const t = tipos.map((x) => [...x]);
  // Regla 1 (y con ella la 3): la primera etapa es siempre de batallas.
  t[0] = (t[0] ?? []).map(() => "batalla");
  // Regla 2: la última etapa antes del jefe tiene al menos un campamento.
  const ultima = t[E - 1] ?? [];
  if (E > 1 && !ultima.includes("campamento")) {
    ultima[Math.floor(rand() * ultima.length) % ultima.length] = "campamento";
  }
  // Regla 4: ningún camino tiene dos paradas seguidas sin combate (se convierte la primera en batalla).
  for (let e = 0; e < E - 1; e++) {
    (edges[e] ?? []).forEach((dest, i) => {
      const a = t[e]?.[i];
      if (a === undefined || combate(a)) return;
      if (dest.some((j) => !combate(t[e + 1]?.[j] ?? "batalla")))
        (t[e] as TipoEtapa[])[i] = "batalla";
    });
  }
  // Regla 6: mercado o campamento antes de la cuarta etapa en todo camino.
  imposeService(t, edges, rand, pesos.mercado, pesos.campamento);
  // Regla 5 (una élite cuenta como batalla): si aún falla, todas las etapas salvo la última son de combate.
  if (minCombats(t, edges) < 2) {
    for (let e = 0; e < E - 1; e++) {
      t[e] = (t[e] ?? []).map((x) => (combate(x) ? x : "batalla"));
    }
  }
  return t;
}

/** Campamentos por camino desde cada parada hasta el final del acto (máximo y mínimo) y desde el inicio hasta ella. */
function campCounts(t: TipoEtapa[][], edges: number[][][]) {
  const E = t.length;
  const c = (e: number, i: number) => (t[e]?.[i] === "campamento" ? 1 : 0);
  const sufMax: number[][] = [];
  const sufMin: number[][] = [];
  for (let e = E - 1; e >= 0; e--) {
    sufMax[e] = (t[e] ?? []).map((_, i) => {
      const nx = e < E - 1 ? (edges[e]?.[i] ?? []).map((j) => sufMax[e + 1]?.[j] ?? 0) : [0];
      return c(e, i) + Math.max(...nx);
    });
    sufMin[e] = (t[e] ?? []).map((_, i) => {
      const nx = e < E - 1 ? (edges[e]?.[i] ?? []).map((j) => sufMin[e + 1]?.[j] ?? 0) : [0];
      return c(e, i) + Math.min(...nx);
    });
  }
  const preMax: number[][] = [];
  const preMin: number[][] = [];
  for (let e = 0; e < E; e++) {
    const fila = t[e] ?? [];
    if (e === 0) {
      preMax[0] = fila.map((_, i) => c(0, i));
      preMin[0] = fila.map((_, i) => c(0, i));
      continue;
    }
    const antMax = fila.map(() => -Infinity);
    const antMin = fila.map(() => Infinity);
    (edges[e - 1] ?? []).forEach((dest, i) => {
      for (const j of dest) {
        antMax[j] = Math.max(antMax[j] ?? -Infinity, preMax[e - 1]?.[i] ?? 0);
        antMin[j] = Math.min(antMin[j] ?? Infinity, preMin[e - 1]?.[i] ?? 0);
      }
    });
    preMax[e] = fila.map((_, j) => c(e, j) + (antMax[j] ?? 0));
    preMin[e] = fila.map((_, j) => c(e, j) + (antMin[j] ?? 0));
  }
  /** Máximo y mínimo de campamentos de los caminos que pasan por (e, i). */
  const por = (e: number, i: number) => ({
    max: (preMax[e]?.[i] ?? 0) + (sufMax[e]?.[i] ?? 0) - c(e, i),
    min: (preMin[e]?.[i] ?? 0) + (sufMin[e]?.[i] ?? 0) - c(e, i),
  });
  return {
    max: Math.max(...(sufMax[0] ?? [0])),
    min: Math.min(...(sufMin[0] ?? [0])),
    por,
  };
}

/** Predecesores de (e, i): las paradas de la etapa e − 1 con un camino hasta ella. */
const predecesores = (edges: number[][][], e: number, i: number): number[] =>
  e === 0 ? [] : (edges[e - 1] ?? []).flatMap((dest, k) => (dest.includes(i) ? [k] : []));

/**
 * Límite de curaciones (DEC-124, ola 7): todo camino del acto pasa por entre `minC` y `maxC` campamentos. Lo
 * garantiza el generador, no la suerte. Primero quita campamentos de los caminos que se pasan (pasan a mercado o
 * encrucijada, que tampoco son de combate: la regla 4 no cambia), dejando el de la última etapa (regla 2) para el
 * final; después añade campamentos en los caminos que no llegan, preferentemente en paradas sin combate y en la
 * segunda mitad del acto. Si no lo consigue, recurre a columnas de campamentos (siempre válido).
 */
function imposeCamps(
  t: TipoEtapa[][],
  edges: number[][][],
  rand: () => number,
  pesos: Readonly<Record<TipoEtapa, number>>,
  minC: number,
  maxC: number,
): void {
  const E = t.length;
  const sinCombate = (): TipoEtapa => {
    const total = pesos.mercado + pesos.encrucijada;
    return total <= 0 || rand() * total < pesos.mercado ? "mercado" : "encrucijada";
  };
  for (let guard = 0; guard < 200; guard++) {
    const k = campCounts(t, edges);
    if (k.max <= maxC) break;
    const sobran: [number, number][] = [];
    t.forEach((fila, e) =>
      fila.forEach((x, i) => {
        if (x === "campamento" && k.por(e, i).max > maxC) sobran.push([e, i]);
      }),
    );
    const fuera = sobran.filter(([e]) => e < E - 1);
    const lista = fuera.length > 0 ? fuera : sobran;
    const [e, i] = lista[Math.floor(rand() * lista.length) % lista.length] ?? [0, 0];
    // En las etapas 2 y 3 queda un mercado (regla 6: servicio antes de la cuarta etapa).
    (t[e] as TipoEtapa[])[i] = e <= 2 ? "mercado" : sinCombate();
  }
  for (let guard = 0; guard < 200; guard++) {
    const k = campCounts(t, edges);
    if (k.min >= minC) break;
    const cands: { e: number; i: number; peso: number }[] = [];
    t.forEach((fila, e) =>
      fila.forEach((x, i) => {
        if (e === 0 || x === "campamento") return;
        const p = k.por(e, i);
        if (p.min >= minC || p.max + 1 > maxC) return;
        const vecinos = [
          ...predecesores(edges, e, i).map((j) => t[e - 1]?.[j]),
          ...(edges[e]?.[i] ?? []).map((j) => t[e + 1]?.[j]),
        ];
        const enCombate = combate(x);
        if (enCombate && vecinos.some((v) => v !== undefined && !combate(v))) return;
        cands.push({ e, i, peso: (enCombate ? 1 : 4) * (e >= E / 2 ? 3 : 1) });
      }),
    );
    if (cands.length === 0) break;
    const total = cands.reduce((s, x) => s + x.peso, 0);
    let r = rand() * total;
    const elegido = cands.find((x) => (r -= x.peso) < 0) ?? cands[cands.length - 1];
    if (elegido) (t[elegido.e] as TipoEtapa[])[elegido.i] = "campamento";
  }
  const k = campCounts(t, edges);
  if (k.min >= minC && k.max <= maxC && minCombats(t, edges) >= 2) return;
  // Columnas: la última etapa y, si hace falta más de una, cada dos etapas hacia atrás; los demás campamentos pasan
  // a mercado o encrucijada y las paradas sin combate junto a una columna, a batalla (regla 4).
  const columnas: number[] = [];
  for (let n = 0, e = E - 1; n < minC && e >= 1; n++, e -= 2) columnas.push(e);
  t.forEach((fila, e) =>
    fila.forEach((x, i) => {
      if (x === "campamento" && !columnas.includes(e))
        (t[e] as TipoEtapa[])[i] = e <= 2 ? "mercado" : sinCombate();
    }),
  );
  for (const e of columnas) {
    t[e] = (t[e] ?? []).map(() => "campamento");
    for (const v of [e - 1, e + 1])
      if (v >= 0 && v < E && !columnas.includes(v))
        t[v] = (t[v] ?? []).map((x) => (combate(x) ? x : "batalla"));
  }
}

/** Paradas de todos los actos con sus caminos y los tramos base de cada marcha (sorteados de reloj.marchas). */
export function buildStops(config: SendaConfig, seed: number): Record<string, Parada> {
  const marcha = (origen: string, destino: string) =>
    pick(config.reloj.marchas, rngFor(seed, "marcha", origen, destino));
  const [minP, maxP] = config.generador.paradasPorEtapa;
  const pesos = TIPOS.map((x) => config.generador.pesos[x]);
  const out: Record<string, Parada> = {};
  config.actos.forEach((acto, ai) => {
    const a = ai + 1;
    const rand = rngFor(seed, "mapa", a);
    const E = acto.etapas;
    const cuantas = Array.from({ length: E }, () => minP + Math.floor(rand() * (maxP - minP + 1)));
    const edges: number[][][] = [];
    for (let e = 0; e < E - 1; e++) {
      const sets = edgeSets(cuantas[e] ?? 1, cuantas[e + 1] ?? 1);
      edges.push(pick(sets, rand));
    }
    const sorteo: TipoEtapa[][] = cuantas.map((n) =>
      Array.from({ length: n }, () => TIPOS[pickWeightedIndex(pesos, rand)] ?? "batalla"),
    );
    const tipos = imposeRules(sorteo, edges, rand, config.generador.pesos);
    // DEC-124: el límite de curaciones por acto lo garantiza el generador.
    const cu = config.curaciones;
    if (cu?.cuentan.includes("campamento")) {
      const [minC, maxC] = cu.campamentosPorCamino;
      imposeCamps(tipos, edges, rand, config.generador.pesos, minC, maxC);
    }
    const id = (e: number, p: number) => `a${a}e${e}p${p}`;
    const jefe = id(E + 1, 0);
    tipos.forEach((fila, e0) => {
      fila.forEach((tipo, p) => {
        const pid = id(e0 + 1, p);
        const destinos = e0 < E - 1 ? (edges[e0]?.[p] ?? []).map((j) => id(e0 + 2, j)) : [jefe];
        out[pid] = {
          id: pid,
          acto: a,
          etapa: e0 + 1,
          tipo,
          siguientes: destinos.map((d) => ({ a: d, tramos: marcha(pid, d) })),
          entrada: e0 === 0 ? marcha(`a${a}`, pid) : null,
        };
      });
    });
    out[jefe] = { id: jefe, acto: a, etapa: E + 1, tipo: "jefe", siguientes: [], entrada: null };
  });
  return out;
}
