/**
 * Informe de balance de La Senda (BRIEF-S §5, ESP-009 §6): funciones puras que resumen sendas jugadas con runSenda
 * y construyen el informe (JSON y Markdown) con la tabla final de indicadores. Las métricas salen de `run.cronica`.
 * DEC-038 (calibración por simulación), DEC-065 (reloj por tramos), DEC-059 (luz), DEC-060 (descansos).
 */
import type { Luz, SendaConfig } from "@perfectday/content";
import { dayLength, deadline, effectiveConfig } from "../clock";
import { runScore } from "../score";
import type { RunEvent, RunState, SendaCtx } from "../types";
import { DUELO_DIFERENCIA_MIN } from "./duelo";
import { LUCES } from "./politicas";
import type { ResultadoSenda } from "./runSenda";

export interface BatallaResumida {
  readonly paradaId: string;
  readonly acto: number;
  readonly ut: number;
  readonly luz: Luz;
  readonly ganada: boolean;
  readonly atascada: boolean;
  /** La batalla empezó pasado el plazo: su rival llevaba recargo del plazo. */
  readonly conRecargo: boolean;
}

/** Lo que el informe necesita de una senda jugada. */
export interface ResumenSenda {
  readonly politica: string;
  readonly companyId: string;
  readonly seed: number;
  /** Ascensión de la senda (R3; 0 en las rondas anteriores). */
  readonly ascension: number;
  /** null si la senda no llegó a crearse. */
  readonly resultado: RunState["resultado"] | null;
  readonly error: string | null;
  /** Parada de la batalla perdida y su número global ((acto − 1) × (etapas + 1) + etapa); null si no se perdió. */
  readonly paradaPerdida: string | null;
  readonly numeroParada: number | null;
  /** Reloj final, en tramos desde el alba del día 1 (DEC-065). */
  readonly relojFinal: number;
  /** Días que duró la senda: relojFinal / tramos de un día. */
  readonly dias: number;
  readonly plazo: number;
  readonly batallas: readonly BatallaResumida[];
  readonly altos: { readonly raso: number; readonly campamento: number };
  readonly acampadas: { readonly raso: number; readonly campamento: number };
  /** Suma de `coste` de los eventos `descansoHecho`. */
  readonly gastoDescansos: number;
  /** Suma de las `provisionesCambiadas` con cantidad positiva. */
  readonly ingreso: number;
  readonly tramosVigilia: number;
  readonly caidas: number;
  readonly cicatrices: number;
  readonly muertes: number;
  readonly malosEncuentros: { readonly marcha: number; readonly acampada: number };
  readonly diasPerfectos: number;
  readonly diasCerrados: number;
  /** Veces que se eligió cada opción de botín. */
  readonly botin: Readonly<Record<string, number>>;
  /** 7 (R2): aflicciones recibidas, maldiciones cargadas al terminar y senda perfecta. */
  readonly aflicciones: number;
  readonly maldicionesAlFinal: number;
  readonly sendaPerfecta: boolean;
  /** 9 (R2): elecciones sacadas de la crónica. Mercado por artículo («recluta» agrupa las ofertas de reclutas);
   *  encuentros y malos encuentros por «encuentro/opción»; pactos por id; campamento por acción. */
  readonly elecciones: Elecciones;
  /** Duelo de luz (R2): una entrada por batalla rejugada con la luz propia y la contraria. */
  readonly duelos: readonly DueloResumido[];
  /** Enseñanzas aprendidas (R3, eventos `ensenanzaAprendida`), por id; las de luz empiezan por «luz.». */
  readonly ensenanzas: Readonly<Record<string, number>>;
}

export interface Elecciones {
  readonly mercado: Readonly<Record<string, number>>;
  readonly encuentros: Readonly<Record<string, number>>;
  readonly malosEncuentros: Readonly<Record<string, number>>;
  readonly pactos: Readonly<Record<string, number>>;
  readonly campamento: Readonly<Record<string, number>>;
}

export interface DueloResumido {
  readonly acto: number;
  readonly propia: { readonly luz: Luz; readonly ganada: boolean };
  readonly contraria: { readonly luz: Luz; readonly ganada: boolean };
}

const contar = (m: Record<string, number>, k: string): void => {
  m[k] = (m[k] ?? 0) + 1;
};
const sumarMapa = (m: Record<string, number>, otro: Readonly<Record<string, number>>): void => {
  for (const [k, n] of Object.entries(otro)) m[k] = (m[k] ?? 0) + n;
};

/** Tramos que la compañía pasó en vigilia, reconstruidos de la crónica (sin contar los de una acampada). */
function tramosEnVigilia(cronica: readonly RunEvent[], vigilia: number): number {
  let ultima = 0;
  let total = 0;
  cronica.forEach((e, i) => {
    if (e.tipo !== "relojAvanzado") return;
    const antes = e.reloj - e.tramos;
    if (e.causa === "descanso") {
      const hecho = cronica.slice(i + 1).find((x) => x.tipo === "descansoHecho");
      if (hecho?.tipo === "descansoHecho" && hecho.descanso !== "alto" && !hecho.comoAlto) {
        ultima = e.reloj;
        return;
      }
    }
    total += Math.max(0, e.reloj - Math.max(antes, ultima + vigilia));
  });
  return total;
}

/** Resume una senda jugada con runSenda para el informe. */
export function resumirSenda(
  ctx: SendaCtx,
  entrada: {
    readonly politica: string;
    readonly companyId: string;
    readonly seed: number;
    readonly ascension?: number;
  },
  res: ResultadoSenda,
  duelos: readonly DueloResumido[] = [],
): ResumenSenda {
  const run = res.run;
  const ascension = run?.ascension ?? entrada.ascension ?? 0;
  const config = effectiveConfig(ctx, ascension);
  const plazo = run ? deadline(ctx, run) : config.reloj.plazo;
  const cronica = run?.cronica ?? [];
  const numero = (paradaId: string): number | null => {
    const p = run?.paradas[paradaId];
    if (!p) return null;
    const etapas = config.actos[p.acto - 1]?.etapas ?? 0;
    return (p.acto - 1) * (etapas + 1) + p.etapa;
  };
  const batallas: BatallaResumida[] = [];
  const altos = { raso: 0, campamento: 0 };
  const acampadas = { raso: 0, campamento: 0 };
  const malos = { marcha: 0, acampada: 0 };
  const botin: Record<string, number> = {};
  const elecciones = {
    mercado: {} as Record<string, number>,
    encuentros: {} as Record<string, number>,
    malosEncuentros: {} as Record<string, number>,
    pactos: {} as Record<string, number>,
    campamento: {} as Record<string, number>,
  };
  const ensenanzas: Record<string, number> = {};
  let aflicciones = 0;
  let gasto = 0;
  let ingreso = 0;
  let caidas = 0;
  let cicatrices = 0;
  let muertes = 0;
  let perdida: string | null = null;
  for (const e of cronica) {
    switch (e.tipo) {
      case "batallaResuelta":
        batallas.push({
          paradaId: e.paradaId,
          acto: run?.paradas[e.paradaId]?.acto ?? 1,
          ut: e.ut,
          luz: e.luz,
          ganada: e.ganada,
          atascada: e.motivo === "atascada",
          conRecargo: e.reloj > plazo,
        });
        break;
      case "descansoHecho":
        (e.descanso === "alto" || e.comoAlto ? altos : acampadas)[e.lugar] += 1;
        gasto += e.coste;
        break;
      case "provisionesCambiadas":
        if (e.cantidad > 0) ingreso += e.cantidad;
        break;
      case "unidadCaida":
        caidas += 1;
        break;
      case "cicatrizRecibida":
        cicatrices += 1;
        break;
      case "unidadMuerta":
        muertes += 1;
        break;
      case "malEncuentro":
        malos[e.origen] += 1;
        break;
      case "botinElegido":
        contar(botin, e.opcionId);
        break;
      case "compra":
        contar(elecciones.mercado, e.articuloId.startsWith("recluta.") ? "recluta" : e.articuloId);
        break;
      case "opcionElegida":
        contar(
          e.paradaId === null ? elecciones.malosEncuentros : elecciones.encuentros,
          `${e.encuentroId}/${e.opcionId}`,
        );
        break;
      case "reliquiaObtenida":
        if (e.clase === "pacto") contar(elecciones.pactos, e.reliquiaId);
        break;
      case "campamentoUsado":
        contar(elecciones.campamento, e.accion);
        break;
      case "afliccionRecibida":
        aflicciones += 1;
        break;
      case "ensenanzaAprendida":
        contar(ensenanzas, e.id);
        break;
      case "sendaTerminada":
        if (e.resultado === "derrota") perdida = e.paradaId;
        break;
      default:
        break;
    }
  }
  return {
    politica: entrada.politica,
    companyId: entrada.companyId,
    seed: entrada.seed,
    ascension,
    resultado: run?.resultado ?? null,
    error: res.error,
    paradaPerdida: perdida,
    numeroParada: perdida === null ? null : numero(perdida),
    relojFinal: run?.reloj ?? 0,
    dias: (run?.reloj ?? 0) / dayLength(config),
    plazo,
    batallas,
    altos,
    acampadas,
    gastoDescansos: gasto,
    ingreso,
    tramosVigilia: tramosEnVigilia(cronica, config.reloj.vigilia.tramos),
    caidas,
    cicatrices,
    muertes,
    malosEncuentros: malos,
    diasPerfectos: run?.diasPerfectos ?? 0,
    diasCerrados: run?.diasCerrados ?? 0,
    botin,
    aflicciones,
    maldicionesAlFinal: (run?.reliquias ?? []).filter(
      (id) => config.reliquias.lista.find((r) => r.id === id)?.clase === "maldicion",
    ).length,
    sendaPerfecta: run !== null && run.resultado === "victoria" && runScore(ctx, run).sendaPerfecta,
    elecciones,
    duelos,
    ensenanzas,
  };
}

// ── Estadística ─────────────────────────────────────────────────────────────────────────────────

const redondear = (x: number, d = 1): number => Math.round(x * 10 ** d) / 10 ** d;
/** Porcentaje con un decimal; null si no hay base (nunca divide por cero). */
export const porcentaje = (a: number, b: number): number | null =>
  b > 0 ? redondear((100 * a) / b) : null;
const media = (xs: readonly number[]): number | null =>
  xs.length > 0 ? redondear(xs.reduce((s, x) => s + x, 0) / xs.length, 2) : null;
const porSenda = (total: number, n: number): number | null =>
  n > 0 ? redondear(total / n, 2) : null;
export function mediana(xs: readonly number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return redondear(s.length % 2 === 1 ? (s[m] ?? 0) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2, 2);
}
/** Percentil por rango más cercano. */
export function percentil(xs: readonly number[], p: number): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))] ?? null;
}
const suma = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0);

// ── Informe ─────────────────────────────────────────────────────────────────────────────────────

/** Luz de la mayoría de las batallas de una senda (en empate, la primera en el orden de LUCES); null sin batallas. */
function luzMayoritaria(batallas: readonly BatallaResumida[]): Luz | null {
  let mejor: Luz | null = null;
  let n = 0;
  for (const luz of LUCES) {
    const k = batallas.filter((b) => b.luz === luz).length;
    if (k > n) [mejor, n] = [luz, k];
  }
  return mejor;
}

export interface GrupoInforme {
  readonly politica: string;
  readonly companyId: string;
  /** Ascensión (R3): el informe agrupa por política, compañía y ascensión. */
  readonly ascension: number;
  readonly sendas: number;
  /** 1. Sendas ganadas. */
  readonly ganadas: number;
  readonly pctGanadas: number | null;
  /** 2. Parada en la que se pierde: histograma por parada y mediana del número global de parada. */
  readonly derrotas: number;
  readonly histogramaPerdida: Readonly<Record<string, number>>;
  readonly medianaParadaPerdida: number | null;
  /** 3. Reloj de la senda (sobre las sendas ganadas, salvo las batallas con recargo). */
  readonly diasMedia: number | null;
  readonly diasMediana: number | null;
  readonly ganadasAntesDelPlazo: number;
  readonly pctAntesDelPlazo: number | null;
  readonly tramosMargenMediana: number | null;
  readonly batallas: number;
  readonly batallasConRecargo: number;
  /** 4. Luz. */
  readonly batallasPorLuz: Readonly<Record<Luz, number>>;
  readonly pctPorLuz: Readonly<Record<Luz, number | null>>;
  readonly porLuzMayoritaria: Readonly<
    Record<Luz, { readonly sendas: number; readonly ganadas: number }>
  >;
  /** 5. Descansos, por senda; gasto como % del ingreso. */
  readonly altosRaso: number | null;
  readonly altosCampamento: number | null;
  readonly acampadasRaso: number | null;
  readonly acampadasCampamento: number | null;
  readonly gastoDescansos: number;
  readonly ingreso: number;
  readonly pctGastoDescansos: number | null;
  readonly tramosVigilia: number | null;
  /** 6. Por senda. */
  readonly caidas: number | null;
  readonly cicatrices: number | null;
  readonly muertes: number | null;
  /** 7 (R2). */
  readonly malosEncuentros: { readonly marcha: number | null; readonly acampada: number | null };
  readonly diasPerfectosPorGanada: number | null;
  readonly afliccionesPorSenda: number | null;
  readonly maldicionesAlFinal: number | null;
  readonly sendasPerfectas: number;
  /** Muertes definitivas por senda ganada (las de las sendas ganadas entre las ganadas). */
  readonly muertesPorGanada: number | null;
  /** 8. UT por batalla y acto. */
  readonly ut: Readonly<
    Record<
      string,
      {
        readonly n: number;
        readonly p10: number | null;
        readonly mediana: number | null;
        readonly p90: number | null;
      }
    >
  >;
  /** 9. Opciones de botín elegidas y, desde R2, el resto de elecciones. */
  readonly botin: Readonly<Record<string, number>>;
  readonly elecciones: Elecciones;
  /** 10 (R2). Duelo de luz: batallas rejugadas y % ganadas con la luz propia y con la contraria. */
  readonly duelo: {
    readonly batallas: number;
    readonly pctPropia: number | null;
    readonly pctContraria: number | null;
    /** Ventaja de luz en puntos: pctPropia − pctContraria; null sin duelos. */
    readonly ventaja: number | null;
  };
  /** R3. Enseñanzas aprendidas por senda (todas y las de luz) y reparto por id. */
  readonly ensenanzasPorSenda: number | null;
  readonly ensenanzasDeLuzPorSenda: number | null;
  readonly ensenanzas: Readonly<Record<string, number>>;
  /** R3. Hito de «Los Noctámbulos»: sendas ganadas sin ninguna batalla de día, y su % sobre las sendas jugadas. */
  readonly ganadasSinDia: number;
  readonly pctGanadasSinDia: number | null;
  /** 10. Atascadas y errores. */
  readonly atascadas: number;
  readonly pctAtascadas: number | null;
  readonly conError: number;
  readonly errores: Readonly<Record<string, number>>;
}

/** ¿Senda ganada sin ninguna batalla de día? (hito de «Los Noctámbulos», como runUnlocks). */
export const ganadaSinDia = (r: ResumenSenda): boolean =>
  r.resultado === "victoria" && r.batallas.every((b) => b.luz !== "dia");

function grupo(
  politica: string,
  companyId: string,
  ascension: number,
  rs: readonly ResumenSenda[],
): GrupoInforme {
  const n = rs.length;
  const ganadas = rs.filter((r) => r.resultado === "victoria");
  const derrotas = rs.filter((r) => r.resultado === "derrota");
  const histo: Record<string, number> = {};
  for (const r of derrotas) {
    if (r.paradaPerdida !== null) histo[r.paradaPerdida] = (histo[r.paradaPerdida] ?? 0) + 1;
  }
  const batallas = rs.flatMap((r) => r.batallas);
  const porLuz = Object.fromEntries(
    LUCES.map((l) => [l, batallas.filter((b) => b.luz === l).length]),
  ) as Record<Luz, number>;
  const mayoria = Object.fromEntries(LUCES.map((l) => [l, { sendas: 0, ganadas: 0 }])) as Record<
    Luz,
    { sendas: number; ganadas: number }
  >;
  for (const r of rs) {
    const l = luzMayoritaria(r.batallas);
    if (l === null) continue;
    mayoria[l].sendas += 1;
    if (r.resultado === "victoria") mayoria[l].ganadas += 1;
  }
  const actos = [...new Set(batallas.map((b) => b.acto))].sort((a, b) => a - b);
  const ut = Object.fromEntries(
    actos.map((a) => {
      const xs = batallas.filter((b) => b.acto === a).map((b) => b.ut);
      return [
        String(a),
        { n: xs.length, p10: percentil(xs, 0.1), mediana: mediana(xs), p90: percentil(xs, 0.9) },
      ];
    }),
  );
  const botin: Record<string, number> = {};
  const errores: Record<string, number> = {};
  const ensenanzas: Record<string, number> = {};
  const elecciones = {
    mercado: {} as Record<string, number>,
    encuentros: {} as Record<string, number>,
    malosEncuentros: {} as Record<string, number>,
    pactos: {} as Record<string, number>,
    campamento: {} as Record<string, number>,
  };
  for (const r of rs) {
    sumarMapa(botin, r.botin);
    sumarMapa(elecciones.mercado, r.elecciones.mercado);
    sumarMapa(elecciones.encuentros, r.elecciones.encuentros);
    sumarMapa(elecciones.malosEncuentros, r.elecciones.malosEncuentros);
    sumarMapa(elecciones.pactos, r.elecciones.pactos);
    sumarMapa(elecciones.campamento, r.elecciones.campamento);
    sumarMapa(ensenanzas, r.ensenanzas);
    if (r.error !== null) contar(errores, r.error);
  }
  const duelos = rs.flatMap((r) => r.duelos);
  const pctPropia = porcentaje(duelos.filter((d) => d.propia.ganada).length, duelos.length);
  const pctContraria = porcentaje(duelos.filter((d) => d.contraria.ganada).length, duelos.length);
  const atascadas = batallas.filter((b) => b.atascada).length;
  const gasto = suma(rs.map((r) => r.gastoDescansos));
  const antes = ganadas.filter((r) => r.relojFinal <= r.plazo).length;
  const ingreso = suma(rs.map((r) => r.ingreso));
  const totalEnsenanzas = suma(Object.values(ensenanzas));
  const deLuz = suma(
    Object.entries(ensenanzas)
      .filter(([id]) => id.startsWith("luz."))
      .map(([, k]) => k),
  );
  const sinDia = rs.filter(ganadaSinDia).length;
  return {
    politica,
    companyId,
    ascension,
    sendas: n,
    ganadas: ganadas.length,
    pctGanadas: porcentaje(ganadas.length, n),
    derrotas: derrotas.length,
    histogramaPerdida: histo,
    medianaParadaPerdida: mediana(
      derrotas.flatMap((r) => (r.numeroParada === null ? [] : [r.numeroParada])),
    ),
    diasMedia: media(ganadas.map((r) => r.dias)),
    diasMediana: mediana(ganadas.map((r) => r.dias)),
    ganadasAntesDelPlazo: antes,
    pctAntesDelPlazo: porcentaje(antes, ganadas.length),
    tramosMargenMediana: mediana(ganadas.map((r) => r.plazo - r.relojFinal)),
    batallas: batallas.length,
    batallasConRecargo: batallas.filter((b) => b.conRecargo).length,
    batallasPorLuz: porLuz,
    pctPorLuz: Object.fromEntries(
      LUCES.map((l) => [l, porcentaje(porLuz[l], batallas.length)]),
    ) as Record<Luz, number | null>,
    porLuzMayoritaria: mayoria,
    altosRaso: porSenda(suma(rs.map((r) => r.altos.raso)), n),
    altosCampamento: porSenda(suma(rs.map((r) => r.altos.campamento)), n),
    acampadasRaso: porSenda(suma(rs.map((r) => r.acampadas.raso)), n),
    acampadasCampamento: porSenda(suma(rs.map((r) => r.acampadas.campamento)), n),
    gastoDescansos: gasto,
    ingreso,
    pctGastoDescansos: porcentaje(gasto, ingreso),
    tramosVigilia: porSenda(suma(rs.map((r) => r.tramosVigilia)), n),
    caidas: porSenda(suma(rs.map((r) => r.caidas)), n),
    cicatrices: porSenda(suma(rs.map((r) => r.cicatrices)), n),
    muertes: porSenda(suma(rs.map((r) => r.muertes)), n),
    malosEncuentros: {
      marcha: porSenda(suma(rs.map((r) => r.malosEncuentros.marcha)), n),
      acampada: porSenda(suma(rs.map((r) => r.malosEncuentros.acampada)), n),
    },
    diasPerfectosPorGanada: porSenda(suma(ganadas.map((r) => r.diasPerfectos)), ganadas.length),
    afliccionesPorSenda: porSenda(suma(rs.map((r) => r.aflicciones)), n),
    maldicionesAlFinal: porSenda(suma(rs.map((r) => r.maldicionesAlFinal)), n),
    sendasPerfectas: rs.filter((r) => r.sendaPerfecta).length,
    muertesPorGanada: porSenda(suma(ganadas.map((r) => r.muertes)), ganadas.length),
    ut,
    botin,
    elecciones,
    duelo: {
      batallas: duelos.length,
      pctPropia,
      pctContraria,
      ventaja:
        pctPropia === null || pctContraria === null ? null : redondear(pctPropia - pctContraria),
    },
    ensenanzasPorSenda: porSenda(totalEnsenanzas, n),
    ensenanzasDeLuzPorSenda: porSenda(deLuz, n),
    ensenanzas,
    ganadasSinDia: sinDia,
    pctGanadasSinDia: porcentaje(sinDia, n),
    atascadas,
    pctAtascadas: porcentaje(atascadas, batallas.length),
    conError: rs.filter((r) => r.error !== null).length,
    errores,
  };
}

export interface FilaIndicador {
  readonly indicador: string;
  readonly objetivo: string;
  /** Valor medido (en la unidad de `unidad`), con uno o dos decimales; null si no hay datos (marca «no cumple»). */
  readonly valor: number | null;
  /** Sufijo del valor en el Markdown: " %", " días", " puntos" o "". */
  readonly unidad: string;
  /** Texto del valor medido cuando el número solo no lo explica (por ejemplo, el botín de «codicioso»). */
  readonly texto: string | null;
  readonly cumple: boolean;
}

interface Objetivo {
  readonly min?: number;
  readonly max?: number;
  /** El máximo no se alcanza («menos del …»). */
  readonly maxExclusivo?: boolean;
}

const cumple = (valor: number | null, o: Objetivo): boolean =>
  valor !== null &&
  (o.min === undefined || valor >= o.min) &&
  (o.max === undefined || (o.maxExclusivo === true ? valor < o.max : valor <= o.max));

const fila = (
  indicador: string,
  objetivo: string,
  o: Objetivo,
  valor: number | null,
  unidad = " %",
  texto: string | null = null,
): FilaIndicador => ({
  indicador,
  objetivo,
  valor,
  unidad,
  texto,
  cumple: cumple(valor, o),
});

/** Ids de las opciones de `botin.tabla` que se ofrecen (peso > 0). */
const opcionesDeBotin = (config: SendaConfig): readonly string[] =>
  config.botin.tabla.filter((t) => t.peso > 0).map((t) => t.id);

/** Reparto de las elecciones de botín entre las opciones de `botin.tabla` que se ofrecen (`ids`). */
export function repartoBotin(
  ids: readonly string[],
  botin: Readonly<Record<string, number>>,
): readonly { readonly id: string; readonly n: number; readonly pct: number | null }[] {
  const total = suma(ids.map((id) => botin[id] ?? 0));
  return ids.map((id) => ({ id, n: botin[id] ?? 0, pct: porcentaje(botin[id] ?? 0, total) }));
}

/** Indicadores de la tabla final (apartado 11): los provisionales de R1 o los de ESP-008 §14 en R2 y R3. */
function indicadores(
  ronda: 1 | 2 | 3,
  gruposTodos: readonly GrupoInforme[],
  resumenesTodos: readonly ResumenSenda[],
  config: SendaConfig,
): FilaIndicador[] {
  // Los indicadores se miden en la ascensión 0 y, en R3, con las compañías iniciales (ESP-008 §14); las batallas
  // atascadas, con todo. Las ascensiones y las compañías desbloqueables van en el apartado 12.
  const iniciales = new Set(
    config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id),
  );
  const enBase = (x: { readonly ascension: number; readonly companyId: string }) =>
    x.ascension === 0 && (ronda < 3 || iniciales.has(x.companyId));
  const grupos = gruposTodos.filter(enBase);
  const resumenes = resumenesTodos.filter(enBase);
  const de = (p: string) => grupos.filter((g) => g.politica === p);
  const mediaGanadas = (p: string) => {
    const xs = de(p).flatMap((g) => (g.pctGanadas === null ? [] : [g.pctGanadas]));
    return xs.length > 0 ? redondear(suma(xs) / xs.length) : null;
  };
  const cauto = de("cauto");
  const ganadasCauto = suma(cauto.map((g) => g.ganadas));
  const antesDelPlazo = porcentaje(suma(cauto.map((g) => g.ganadasAntesDelPlazo)), ganadasCauto);
  const batallasCauto = suma(cauto.map((g) => g.batallas));
  const nocheOCrepusculo = porcentaje(
    suma(cauto.map((g) => g.batallasPorLuz.noche + g.batallasPorLuz.crepusculo)),
    batallasCauto,
  );
  const atascadas = fila(
    "Batallas atascadas (todas las políticas)",
    "Menos del 1 %",
    { max: 1, maxExclusivo: true },
    porcentaje(suma(gruposTodos.map((g) => g.atascadas)), suma(gruposTodos.map((g) => g.batallas))),
  );
  if (ronda === 1) {
    return [
      fila(
        "Sendas ganadas por «cauto» (media de las compañías)",
        "50–70 %",
        { min: 50, max: 70 },
        mediaGanadas("cauto"),
      ),
      fila(
        "Sendas ganadas por «aleatorio» (media de las compañías)",
        "Menos del 25 %",
        { max: 25, maxExclusivo: true },
        mediaGanadas("aleatorio"),
      ),
      fila(
        "Sendas ganadas que terminan antes del plazo («cauto»)",
        "40–70 %",
        { min: 40, max: 70 },
        antesDelPlazo,
      ),
      fila(
        "Batallas que empiezan de noche o en el crepúsculo («cauto»)",
        "10–45 %",
        { min: 10, max: 45 },
        nocheOCrepusculo,
      ),
      atascadas,
    ];
  }
  const rc = resumenes.filter((r) => r.politica === "cauto");
  const rcGanadas = rc.filter((r) => r.resultado === "victoria");
  // Paradas del segundo acto: de (etapas del acto 1 + 2) a (etapas de los actos 1 y 2 + 2).
  const e1 = (config.actos[0]?.etapas ?? 0) + 1;
  const e2 = (config.actos[1]?.etapas ?? 0) + 1;
  const segundo = { min: e1 + 1, max: e1 + e2 };
  const ventajas = cauto.flatMap((g) => (g.duelo.ventaja === null ? [] : [g.duelo.ventaja]));
  const pcts = cauto.flatMap((g) => (g.pctGanadas === null ? [] : [g.pctGanadas]));
  const reparto = repartoBotin(
    opcionesDeBotin(config),
    Object.fromEntries(
      Object.entries(
        de("codicioso").reduce<Record<string, number>>((m, g) => {
          sumarMapa(m, g.botin);
          return m;
        }, {}),
      ),
    ),
  ).filter((x) => x.pct !== null);
  const masElegida = reparto.reduce<(typeof reparto)[number] | undefined>(
    (m, x) => (m === undefined || (x.pct ?? 0) > (m.pct ?? 0) ? x : m),
    undefined,
  );
  const menosElegida = reparto.reduce<(typeof reparto)[number] | undefined>(
    (m, x) => (m === undefined || (x.pct ?? 0) < (m.pct ?? 0) ? x : m),
    undefined,
  );
  const botinCumple =
    masElegida !== undefined &&
    menosElegida !== undefined &&
    (masElegida.pct ?? 0) <= 45 &&
    (menosElegida.pct ?? 0) >= 8;
  return [
    fila(
      "Sendas ganadas por «cauto» (media de las compañías)",
      "25–40 %",
      { min: 25, max: 40 },
      mediaGanadas("cauto"),
    ),
    fila(
      "Sendas ganadas por «aleatorio» (media de las compañías)",
      "Menos del 5 %",
      { max: 5, maxExclusivo: true },
      mediaGanadas("aleatorio"),
    ),
    fila(
      "Parada mediana en la que pierde «cauto»",
      `En el segundo acto (paradas ${segundo.min}–${segundo.max})`,
      segundo,
      mediana(rc.flatMap((r) => (r.numeroParada === null ? [] : [r.numeroParada]))),
      "",
    ),
    fila(
      "Sendas ganadas que terminan antes del plazo («cauto»)",
      "50–70 %",
      { min: 50, max: 70 },
      antesDelPlazo,
    ),
    fila(
      "Días que dura una senda ganada («cauto», media)",
      "2,5–3,5 días",
      { min: 2.5, max: 3.5 },
      media(rcGanadas.map((r) => r.dias)),
      " días",
    ),
    fila(
      "Batallas que empiezan de noche o en el crepúsculo («cauto»)",
      "25–45 %",
      { min: 25, max: 45 },
      nocheOCrepusculo,
    ),
    fila(
      "Ventaja de luchar en la luz propia frente a la contraria (duelo de luz, media de las compañías)",
      "8–15 puntos",
      { min: 8, max: 15 },
      ventajas.length > 0 ? redondear(suma(ventajas) / ventajas.length) : null,
      " puntos",
    ),
    fila(
      "Días perfectos por senda ganada («cauto»)",
      "0,8–1,5",
      { min: 0.8, max: 1.5 },
      porSenda(suma(rcGanadas.map((r) => r.diasPerfectos)), rcGanadas.length),
      "",
    ),
    fila(
      "Provisiones gastadas en descansos («cauto», % del ingreso)",
      "10–20 %",
      { min: 10, max: 20 },
      porcentaje(suma(rc.map((r) => r.gastoDescansos)), suma(rc.map((r) => r.ingreso))),
    ),
    fila(
      "Malos encuentros por senda («cauto»)",
      "1–3",
      { min: 1, max: 3 },
      porSenda(
        suma(rc.map((r) => r.malosEncuentros.marcha + r.malosEncuentros.acampada)),
        rc.length,
      ),
      "",
    ),
    fila(
      "Diferencia de sendas ganadas entre compañías iniciales («cauto»)",
      "10 puntos como máximo",
      { max: 10 },
      pcts.length > 0 ? redondear(Math.max(...pcts) - Math.min(...pcts)) : null,
      " puntos",
    ),
    fila(
      "Muertes definitivas por senda ganada («cauto»)",
      "0,5–1,5",
      { min: 0.5, max: 1.5 },
      porSenda(suma(rcGanadas.map((r) => r.muertes)), rcGanadas.length),
      "",
    ),
    {
      indicador: "Opción de botín más y menos elegida por «codicioso»",
      objetivo: "Ninguna por encima del 45 % ni por debajo del 8 %",
      valor: masElegida?.pct ?? null,
      unidad: " %",
      texto:
        masElegida && menosElegida
          ? `máx. ${masElegida.id} ${v(masElegida.pct, " %")} · mín. ${menosElegida.id} ${v(menosElegida.pct, " %")}`
          : null,
      cumple: botinCumple,
    },
    atascadas,
  ];
}

/** Modo de las sendas de un informe (DEC-080): cada informe es de un solo modo. */
export type ModoInforme = "permanente" | "clasico";

export interface InformeSenda {
  readonly ronda: 1 | 2 | 3;
  readonly fecha: string;
  readonly modo: ModoInforme;
  readonly configuracion: {
    readonly utPorTramo: number;
    readonly plazo: number;
    readonly marchas: readonly number[];
    readonly presupuestoBase: number;
    readonly presupuestoPorParada: number;
  };
  readonly sendas: number;
  readonly grupos: readonly GrupoInforme[];
  readonly tablaFinal: readonly FilaIndicador[];
  /** Ids de las opciones de `botin.tabla` que se ofrecen (peso > 0), para el reparto del botín. */
  readonly botinOpciones: readonly string[];
  /** Compañías iniciales (sin desbloqueo), con las que se miden los indicadores en R3. */
  readonly companiasIniciales: readonly string[];
}

/** Construye el informe de balance a partir de los resúmenes de las sendas, agrupados por política y compañía. */
export function construirInforme(
  resumenes: readonly ResumenSenda[],
  opts: {
    readonly ronda: 1 | 2 | 3;
    readonly fecha: string;
    readonly config: SendaConfig;
    /** Por defecto, "permanente" (el modo principal). */
    readonly modo?: ModoInforme;
  },
): InformeSenda {
  const claves: string[] = [];
  const porClave = new Map<string, ResumenSenda[]>();
  for (const r of resumenes) {
    const k = `${r.politica}\u0000${r.companyId}\u0000${r.ascension}`;
    if (!porClave.has(k)) {
      claves.push(k);
      porClave.set(k, []);
    }
    porClave.get(k)?.push(r);
  }
  const grupos = claves.map((k) => {
    const [politica = "", companyId = "", ascension = "0"] = k.split("\u0000");
    return grupo(politica, companyId, Number(ascension), porClave.get(k) ?? []);
  });
  const c = opts.config;
  return {
    ronda: opts.ronda,
    fecha: opts.fecha,
    modo: opts.modo ?? "permanente",
    configuracion: {
      utPorTramo: c.reloj.utPorTramo,
      plazo: c.reloj.plazo,
      marchas: c.reloj.marchas,
      presupuestoBase: c.rivales.presupuestoBase,
      presupuestoPorParada: c.rivales.presupuestoPorParada,
    },
    sendas: resumenes.length,
    grupos,
    tablaFinal: indicadores(opts.ronda, grupos, resumenes, opts.config),
    botinOpciones: opcionesDeBotin(c),
    companiasIniciales: c.companias.filter((x) => x.desbloqueo === undefined).map((x) => x.id),
  };
}

// ── Markdown ────────────────────────────────────────────────────────────────────────────────────

const v = (x: number | null, sufijo = ""): string =>
  x === null ? "—" : `${String(x).replace(".", ",")}${sufijo}`;
const tabla = (cabecera: readonly string[], filas: readonly (readonly string[])[]): string =>
  [
    `| ${cabecera.join(" | ")} |`,
    `|${cabecera.map(() => "---").join("|")}|`,
    ...filas.map((f) => `| ${f.join(" | ")} |`),
  ].join("\n");
const LUZ_NOMBRE: Readonly<Record<Luz, string>> = {
  dia: "Día",
  crepusculo: "Crepúsculo",
  noche: "Noche",
};

/** Tabla final (apartado 11) en Markdown; es la que el simulador muestra por consola. */
export function tablaFinalMarkdown(informe: InformeSenda): string {
  return tabla(
    ["Indicador", "Objetivo", "Medido", "Resultado"],
    informe.tablaFinal.map((f) => [
      f.indicador,
      f.objetivo,
      f.texto ?? v(f.valor, f.unidad),
      f.cumple ? "cumple" : "no cumple",
    ]),
  );
}

/** Informe en Markdown: apartados 1 a 6, 8, 10 y 11 en R1; 7 y 9 se añaden desde R2. */
export function informeMarkdown(informe: InformeSenda): string {
  const g = informe.grupos;
  const r2 = informe.ronda >= 2;
  const r3 = informe.ronda >= 3;
  // En R3 cada fila es una política, una compañía y una ascensión.
  const cab = r3 ? ["Política", "Compañía", "Ascensión"] : ["Política", "Compañía"];
  const id = (x: GrupoInforme) =>
    r3 ? [x.politica, x.companyId, String(x.ascension)] : [x.politica, x.companyId];
  const c = informe.configuracion;
  const partes: string[] = [
    `# Informe de balance de La Senda — R${informe.ronda} (${informe.fecha})`,
    `Configuración: ${c.utPorTramo} UT por tramo · plazo en el tramo ${c.plazo} · marchas de ${c.marchas.join("/")} tramos · presupuesto rival ${c.presupuestoBase} + ${c.presupuestoPorParada} por parada · ${informe.sendas} sendas en total.`,
    "## 1. Sendas ganadas",
    tabla(
      [...cab, "Sendas", "Ganadas", "%"],
      g.map((x) => [...id(x), String(x.sendas), String(x.ganadas), v(x.pctGanadas, " %")]),
    ),
    "## 2. Parada en la que se pierde",
    tabla(
      [...cab, "Derrotas", "Mediana (nº de parada)", "Histograma"],
      g.map((x) => [
        ...id(x),
        String(x.derrotas),
        v(x.medianaParadaPerdida),
        Object.entries(x.histogramaPerdida)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([p, k]) => `${p}: ${k}`)
          .join(" · ") || "—",
      ]),
    ),
    "## 3. Reloj de la senda",
    "Días, plazo y margen sobre las sendas ganadas; el margen es positivo antes del plazo y negativo con retraso.",
    tabla(
      [
        ...cab,
        "Días (media)",
        "Días (mediana)",
        "Ganadas antes del plazo",
        "Margen mediano (tramos)",
        "Batallas con recargo",
      ],
      g.map((x) => [
        ...id(x),
        v(x.diasMedia),
        v(x.diasMediana),
        v(x.pctAntesDelPlazo, " %"),
        v(x.tramosMargenMediana),
        `${x.batallasConRecargo} de ${x.batallas}`,
      ]),
    ),
    "## 4. Luz",
    tabla(
      [
        ...cab,
        ...LUCES.map((l) => LUZ_NOMBRE[l]),
        ...LUCES.map((l) => `Ganadas con mayoría de ${LUZ_NOMBRE[l].toLowerCase()}`),
      ],
      g.map((x) => [
        ...id(x),
        ...LUCES.map((l) => v(x.pctPorLuz[l], " %")),
        ...LUCES.map(
          (l) => `${x.porLuzMayoritaria[l].ganadas} de ${x.porLuzMayoritaria[l].sendas}`,
        ),
      ]),
    ),
    "## 5. Descansos",
    "Por senda; el gasto es la suma del coste de los descansos como % del ingreso de provisiones.",
    tabla(
      [
        ...cab,
        "Altos al raso",
        "Altos en campamento",
        "Acampadas al raso",
        "Acampadas en campamento",
        "Gasto en descansos",
        "Tramos en vigilia",
      ],
      g.map((x) => [
        ...id(x),
        v(x.altosRaso),
        v(x.altosCampamento),
        v(x.acampadasRaso),
        v(x.acampadasCampamento),
        `${v(x.pctGastoDescansos, " %")} (${x.gastoDescansos} de ${x.ingreso})`,
        v(x.tramosVigilia),
      ]),
    ),
    "## 6. Caídas, cicatrices y muertes",
    "Por senda.",
    tabla(
      [...cab, "Caídas", "Cicatrices", "Muertes"],
      g.map((x) => [...id(x), v(x.caidas), v(x.cicatrices), v(x.muertes)]),
    ),
  ];
  if (r2) {
    partes.push(
      "## 7. Penalizaciones",
      "Por senda, salvo los días perfectos (por senda ganada) y las sendas perfectas (número).",
      tabla(
        [
          ...cab,
          "Malos encuentros al marchar",
          "Malos encuentros al acampar",
          "Aflicciones recibidas",
          "Maldiciones al terminar",
          "Días perfectos por senda ganada",
          "Sendas perfectas",
        ],
        g.map((x) => [
          ...id(x),
          v(x.malosEncuentros.marcha),
          v(x.malosEncuentros.acampada),
          v(x.afliccionesPorSenda),
          v(x.maldicionesAlFinal),
          v(x.diasPerfectosPorGanada),
          String(x.sendasPerfectas),
        ]),
      ),
    );
  }
  const actos = [...new Set(g.flatMap((x) => Object.keys(x.ut)))].sort();
  partes.push(
    "## 8. UT por batalla",
    tabla(
      [...cab, "Acto", "Batallas", "p10", "Mediana", "p90"],
      g.flatMap((x) =>
        actos.map((a) => {
          const u = x.ut[a];
          return [
            ...id(x),
            a,
            String(u?.n ?? 0),
            v(u?.p10 ?? null),
            v(u?.mediana ?? null),
            v(u?.p90 ?? null),
          ];
        }),
      ),
    ),
  );
  if (r2) {
    const lista = (m: Readonly<Record<string, number>>) =>
      Object.entries(m)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, n]) => `${k}: ${n}`)
        .join(" · ") || "—";
    partes.push(
      "## 9. Frecuencia de elecciones",
      "Veces que se elige cada opción, sacadas de la crónica (`botinElegido`, `compra`, `opcionElegida`, `reliquiaObtenida` de clase pacto y `campamentoUsado`).",
      tabla(
        [...cab, "Botín", "Botín (% de la tabla)", "Mercado", "Pactos", "Campamento"],
        g.map((x) => [
          ...id(x),
          lista(x.botin),
          repartoBotin(informe.botinOpciones, x.botin)
            .map((b) => `${b.id} ${v(b.pct, " %")}`)
            .join(" · "),
          lista(x.elecciones.mercado),
          lista(x.elecciones.pactos),
          lista(x.elecciones.campamento),
        ]),
      ),
      "### Encuentros y malos encuentros",
      tabla(
        [...cab, "Encuentros (encuentro/opción)", "Malos encuentros (encuentro/opción)"],
        g.map((x) => [
          ...id(x),
          lista(x.elecciones.encuentros),
          lista(x.elecciones.malosEncuentros),
        ]),
      ),
    );
  }
  partes.push(
    "## 10. Batallas atascadas y sendas con error",
    tabla(
      [...cab, "Atascadas", "% de batallas", "Sendas con error"],
      g.map((x) => [
        ...id(x),
        String(x.atascadas),
        v(x.pctAtascadas, " %"),
        x.conError === 0
          ? "0"
          : `${x.conError} (${Object.entries(x.errores)
              .map(([k, n]) => `${k}: ${n}`)
              .join(", ")})`,
      ]),
    ),
    ...(r2
      ? [
          "### Duelo de luz",
          `Compañías con \`lucesDe().diferencia\` de ${DUELO_DIFERENCIA_MIN} o más, jugadas por «cauto»: la primera batalla de cada acto se rejuega con la luz propia y con la contraria (mismo rival y misma semilla).`,
          tabla(
            [
              ...cab,
              "Batallas rejugadas",
              "Ganadas con la luz propia",
              "Ganadas con la contraria",
              "Ventaja (puntos)",
            ],
            g
              .filter((x) => x.duelo.batallas > 0)
              .map((x) => [
                ...id(x),
                String(x.duelo.batallas),
                v(x.duelo.pctPropia, " %"),
                v(x.duelo.pctContraria, " %"),
                v(x.duelo.ventaja),
              ]),
          ),
        ]
      : []),
    "## 11. Tabla final",
    informe.ronda === 1
      ? "Indicadores provisionales de R1 (un acto): detectan números rotos, no dan el balance por bueno."
      : informe.ronda === 2
        ? "Indicadores de la senda completa (ESP-008 §14)."
        : `Indicadores de la senda completa (ESP-008 §14), medidos en la ascensión 0 con las compañías iniciales (${informe.companiasIniciales.join(", ")}); las batallas atascadas, con todas las sendas. Las ascensiones y las compañías desbloqueables, en el apartado 12.`,
    tablaFinalMarkdown(informe),
  );
  if (r3) partes.push(...apartado12(informe));
  return `${partes.join("\n\n")}\n`;
}

/** Media de los % de sendas ganadas de unos grupos (null si ninguno tiene sendas). */
function mediaPct(gs: readonly GrupoInforme[]): number | null {
  const xs = gs.flatMap((g) => (g.pctGanadas === null ? [] : [g.pctGanadas]));
  return xs.length > 0 ? redondear(suma(xs) / xs.length) : null;
}

/**
 * Apartado 12 (R3): sendas ganadas por ascensión y compañía (con la diferencia frente a la ascensión 0), enseñanzas
 * aprendidas y hito de «Los Noctámbulos» (sendas ganadas sin ninguna batalla de día).
 */
function apartado12(informe: InformeSenda): string[] {
  const g = informe.grupos;
  const politicas = [...new Set(g.map((x) => x.politica))];
  const companias = [...new Set(g.map((x) => x.companyId))];
  const ascensiones = [...new Set(g.map((x) => x.ascension))].sort((a, b) => a - b);
  const iniciales = new Set(informe.companiasIniciales);
  const de = (p: string, a: number) => g.filter((x) => x.politica === p && x.ascension === a);
  const filasAsc = politicas.flatMap((p) => {
    const base = mediaPct(de(p, 0).filter((x) => iniciales.has(x.companyId)));
    return ascensiones.map((a) => {
      const gs = de(p, a);
      const ini = mediaPct(gs.filter((x) => iniciales.has(x.companyId)));
      const dif = ini === null || base === null ? null : redondear(ini - base);
      return [
        p,
        String(a),
        ...companias.map((c) => v(gs.find((x) => x.companyId === c)?.pctGanadas ?? null, " %")),
        v(ini, " %"),
        v(mediaPct(gs), " %"),
        a === 0 ? "—" : v(dif),
      ];
    });
  });
  const top = (m: Readonly<Record<string, number>>) =>
    Object.entries(m)
      .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
      .slice(0, 3)
      .map(([k, n]) => `${k}: ${n}`)
      .join(" · ") || "—";
  const filasHito = politicas.flatMap((p) =>
    ascensiones.map((a) => {
      const gs = de(p, a);
      const sendas = suma(gs.map((x) => x.sendas));
      const sinDia = suma(gs.map((x) => x.ganadasSinDia));
      return [
        p,
        String(a),
        `${sinDia} de ${sendas}`,
        v(porcentaje(sinDia, sendas), " %"),
        gs
          .filter((x) => x.ganadasSinDia > 0)
          .map((x) => `${x.companyId}: ${x.ganadasSinDia}`)
          .join(" · ") || "—",
      ];
    }),
  );
  return [
    "## 12. Ascensiones, compañías desbloqueables, enseñanzas e hito de «Los Noctámbulos» (R3)",
    "### Sendas ganadas por ascensión",
    "Media de las compañías iniciales, media de todas y diferencia (en puntos) de la media de las iniciales frente a la ascensión 0.",
    tabla(
      [
        "Política",
        "Ascensión",
        ...companias,
        "Media (iniciales)",
        "Media (todas)",
        "Frente a la ascensión 0",
      ],
      filasAsc,
    ),
    "### Enseñanzas aprendidas",
    "Por senda; las de luz empiezan por «luz.».",
    tabla(
      ["Política", "Compañía", "Ascensión", "Enseñanzas", "De luz", "Más aprendidas"],
      g.map((x) => [
        x.politica,
        x.companyId,
        String(x.ascension),
        v(x.ensenanzasPorSenda),
        v(x.ensenanzasDeLuzPorSenda),
        top(x.ensenanzas),
      ]),
    ),
    "### Hito de «Los Noctámbulos»",
    "Sendas ganadas sin ninguna batalla de día, sobre las sendas jugadas.",
    tabla(["Política", "Ascensión", "Ganadas sin día", "%", "Por compañía"], filasHito),
  ];
}
