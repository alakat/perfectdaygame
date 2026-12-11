/**
 * Informe de balance de La Senda (BRIEF-S §4, ESP-009 §6; v2: ESP-010 §8): funciones puras que resumen sendas jugadas
 * con runSenda y construyen el informe (JSON y Markdown) de un modo, con la tabla de los 34 indicadores de ESP-010
 * §8.1 (más el 35 de DEC-083) y los datos vigilados. Las métricas salen de `run.cronica` y, la participación, de las
 * unidades desplegadas que anota runSenda. DEC-038 (calibración por simulación), DEC-065 (reloj por tramos), DEC-059 (luz), DEC-060
 * (descansos), DEC-074 (indicadores v2), DEC-080 (muerte permanente).
 */
import type { Luz, SendaConfig } from "@perfectday/content";
import { armyCost } from "@perfectday/protocol";
import type { DomainEvent } from "@perfectday/rules-core";
import { rivalCatalog } from "../catalog";
import { dayLength, deadline, effectiveConfig } from "../clock";
import { runScore, runUnlocks } from "../score";
import type { RunEvent, RunState, SendaCtx } from "../types";
import { DUELO_DIFERENCIA_MIN } from "./duelo";
import { LUCES } from "./politicas";
import type { ResultadoSenda } from "./runSenda";

// ── Métricas de combate (R2, S2-02; ESP-010 §8.3) ──────────────────────────────────────────────

/** Métricas de un asalto jugado, de su planteamiento y de sus eventos de dominio. */
export interface MetricasAsalto {
  /** Unidades desplegadas por cada bando y su coste en puntos (`armyCost` sobre `rivalCatalog`). */
  readonly propias: number;
  readonly rivales: number;
  readonly costePropio: number;
  readonly costeRival: number;
  /** Unidades eliminadas de los dos bandos (eventos UnitDied). */
  readonly bajas: number;
  /** Golpes con daño (ataques, contraataques y hechizos) que recibieron las unidades eliminadas, sumados. */
  readonly golpesBajas: number;
  /** Bajas que solo habían recibido un golpe. */
  readonly bajasUnGolpe: number;
  /** Golpes que había recibido cada unidad propia eliminada, en el orden de las bajas (indicador 35; DEC-083). */
  readonly golpesBajasPropias: readonly number[];
  /** Bando de la primera unidad eliminada (A, la compañía; B, el rival); null sin bajas. */
  readonly primeraBaja: "A" | "B" | null;
  /** La primera baja fue una unidad propia eliminada por «Sentencia». */
  readonly primeraBajaSentencia: boolean;
  /** Unidades propias eliminadas por «Sentencia». */
  readonly muertesSentencia: number;
}

/**
 * Métricas de combate de un asalto a partir de sus eventos de dominio. `propios` son los ids de partida de la
 * compañía (las claves de `BattleSetup.unidades`). Un golpe es un ataque, un contraataque o un hechizo con daño (o con
 * efecto de muerte); los ticks de un estado no son golpes. Una baja es de «Sentencia» si lo último que la alcanzó fue
 * ese hechizo con efecto de muerte.
 */
export function metricasDeCombate(
  events: readonly DomainEvent[],
  propios: ReadonlySet<string>,
  sentenciaId: string,
): Pick<
  MetricasAsalto,
  | "bajas"
  | "golpesBajas"
  | "bajasUnGolpe"
  | "golpesBajasPropias"
  | "primeraBaja"
  | "primeraBajaSentencia"
  | "muertesSentencia"
> {
  const golpes = new Map<string, number>();
  const porSentencia = new Set<string>();
  const golpe = (id: string) => golpes.set(id, (golpes.get(id) ?? 0) + 1);
  let bajas = 0;
  let golpesBajas = 0;
  let bajasUnGolpe = 0;
  const golpesBajasPropias: number[] = [];
  let primeraBaja: "A" | "B" | null = null;
  let primeraBajaSentencia = false;
  let muertesSentencia = 0;
  for (const e of events) {
    if (e.type === "AttackResolved" || e.type === "CounterAttackResolved") {
      if (e.damage > 0) {
        golpe(e.defenderId);
        porSentencia.delete(e.defenderId);
      }
    } else if (e.type === "SpellEffectResolved") {
      const muerte = e.effect === "death" && !e.failure;
      if (e.damageDelta > 0 || muerte) {
        golpe(e.targetId);
        if (muerte && e.spellId === sentenciaId) porSentencia.add(e.targetId);
        else porSentencia.delete(e.targetId);
      }
    } else if (e.type === "UnitDied") {
      const g = golpes.get(e.unitId) ?? 0;
      const propia = propios.has(e.unitId);
      const sentencia = propia && porSentencia.has(e.unitId);
      bajas += 1;
      golpesBajas += g;
      if (g === 1) bajasUnGolpe += 1;
      if (propia) golpesBajasPropias.push(g);
      if (sentencia) muertesSentencia += 1;
      if (primeraBaja === null) {
        primeraBaja = propia ? "A" : "B";
        primeraBajaSentencia = sentencia;
      }
    }
  }
  return {
    bajas,
    golpesBajas,
    bajasUnGolpe,
    golpesBajasPropias,
    primeraBaja,
    primeraBajaSentencia,
    muertesSentencia,
  };
}

/**
 * Unidades y coste en puntos de cada bando del asalto en curso (fase "batalla"): las desplegadas de la compañía y
 * las rivales del asalto, con `armyCost` sobre `rivalCatalog` (la variante de «Sentencia» cuesta como su arquetipo).
 */
export function costesDeAsalto(
  ctx: SendaCtx,
  run: RunState,
): Pick<MetricasAsalto, "propias" | "rivales" | "costePropio" | "costeRival"> {
  const p = run.pendiente;
  if (p?.fase !== "batalla") return { propias: 0, rivales: 0, costePropio: 0, costeRival: 0 };
  const catalog = rivalCatalog(ctx);
  const propias = p.desplegadas.flatMap((k) => {
    const u = run.compania.find((x) => x.key === k);
    return u ? [{ unitId: u.unitId, rank: u.rank }] : [];
  });
  const rivales = (p.rival.asaltos[p.asalto - 1]?.units ?? []).map((u) => ({
    unitId: u.unitId,
    rank: u.rank,
  }));
  return {
    propias: propias.length,
    rivales: rivales.length,
    costePropio: armyCost(catalog, { units: propias } as never),
    costeRival: armyCost(catalog, { units: rivales } as never),
  };
}

/** Tipo de una parada de combate para el informe: el jefe del último acto es el jefe final. */
export type TipoBatalla = "batalla" | "elite" | "jefe" | "jefeFinal";

/** Una parada de combate (todos sus asaltos), de su evento `batallaResuelta` (ESP-010 §8.3). */
export interface BatallaResumida {
  readonly paradaId: string;
  readonly acto: number;
  readonly tipo: TipoBatalla;
  readonly ut: number;
  /** Tramos gastados (0 si no se ganó: la derrota no avanza el reloj). */
  readonly tramos: number;
  readonly luz: Luz;
  readonly ganada: boolean;
  readonly atascada: boolean;
  /** La batalla empezó pasado el plazo: su rival llevaba refuerzos (recargo del plazo). */
  readonly conRecargo: boolean;
  readonly asaltos: number;
  readonly unidadesRival: number;
  readonly plantillaId: string;
  /** Unidades que participaron (ESP-010 §3.2). */
  readonly participantes: readonly string[];
  /** Unidades desplegadas (de runSenda; [] si no se conocen). */
  readonly desplegadas: readonly string[];
  /** Bajas propias: muertes con muerte permanente, caídas en el modo clásico. */
  readonly bajas: number;
  /** Métricas de combate de cada asalto (R2, de runSenda; [] si no se conocen). */
  readonly metricas: readonly MetricasAsalto[];
  /** Algún asalto llevaba una portadora de «Sentencia» (R2; false si no se conoce). */
  readonly conSentencia: boolean;
}

/** Un ascenso: la unidad, el rango y cuántas batallas se habían ganado (la «batalla del ascenso») y en qué acto. */
export interface AscensoResumido {
  readonly unidad: string;
  readonly rango: number;
  readonly batalla: number;
  readonly acto: number;
}

/** Lo que el informe necesita de una senda jugada. */
export interface ResumenSenda {
  readonly politica: string;
  readonly companyId: string;
  readonly seed: number;
  /** Ascensión de la senda (R3; 0 en las rondas anteriores). */
  readonly ascension: number;
  /** Modo de la senda (DEC-080). */
  readonly modo: ModoInforme;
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
  /**
   * Ola 7 (DEC-123, DEC-124): encrucijadas visitadas y curaciones que cuentan para el límite (descansos en un
   * campamento y opciones de botín de `curaciones.cuentan`). Opcionales: los informes anteriores no las llevan.
   */
  readonly encrucijadas?: number;
  readonly curaciones?: number;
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
  /**
   * Enseñanzas de rival (R3, S3-04 (c)): veces que se ofreció cada una (de runSenda: una por botín o visita al
   * mercado) y veces que se eligió (eventos `ensenanzaAprendida` con un id de `rivales.ensenables`).
   */
  readonly ensenanzasDeRival: {
    readonly ofrecidas: Readonly<Record<string, number>>;
    readonly elegidas: Readonly<Record<string, number>>;
  };
  // ── v2 (ESP-010 §8.3) ──
  /** Paradas visitadas. */
  readonly paradas: number;
  /** Mayor acto alcanzado (0 si no visitó ninguna parada). */
  readonly actoMaximo: number;
  readonly ascensos: readonly AscensoResumido[];
  /** Plazas compradas, con el tramo (reloj) de la compra, su precio y el lugar. */
  readonly plazas: readonly {
    readonly reloj: number;
    readonly precio: number;
    readonly lugar: "mercado" | "campamento";
  }[];
  /** Unidades reclutadas (eventos `unidadReclutada`). */
  readonly reclutadas: number;
  /** Muertes con su parada y su número global de parada. */
  readonly muertesDetalle: readonly {
    readonly unidad: string;
    readonly paradaId: string;
    readonly numeroParada: number | null;
    readonly causa: "muertePermanente" | "cicatrices";
  }[];
  /** Provisiones gastadas por concepto (`causa` de las `provisionesCambiadas` negativas), en positivo. */
  readonly gastos: Readonly<Record<string, number>>;
  /** Provisiones que le quedaban al terminar. */
  readonly sobrantes: number;
  /** Rango final de las titulares: las vivas al terminar que participaron en la última batalla. */
  readonly rangosTitulares: readonly number[];
  /** Alguna unidad viva al terminar es héroe (rango de `compania.rangoHeroe` o más). */
  readonly conHeroe: boolean;
  /** Desbloqueos que consigue la senda (`runUnlocks`; R2, para el hito de Los Noctámbulos). */
  readonly desbloqueos: readonly string[];
}

export interface Elecciones {
  readonly mercado: Readonly<Record<string, number>>;
  readonly encuentros: Readonly<Record<string, number>>;
  readonly malosEncuentros: Readonly<Record<string, number>>;
  readonly pactos: Readonly<Record<string, number>>;
  readonly campamento: Readonly<Record<string, number>>;
}

/** Una batalla rejugada en el duelo de luz (R2: élites y jefes, primer asalto; DEC-071). */
export interface DueloResumido {
  readonly acto: number;
  readonly tipo: TipoBatalla;
  /** Luz propia de la compañía al jugarla (`lucesDe`). */
  readonly propia: Luz;
  /** ¿Se gana con cada luz jugada? (día y noche; también el crepúsculo si la luz propia es el crepúsculo). */
  readonly porLuz: Readonly<Partial<Record<Luz, boolean>>>;
}

/** Métricas del duelo de luz de un conjunto de batallas rejugadas (ESP-010 §8.1, indicador 32). */
export interface MetricasDuelo {
  /** Duelos de compañías con luz propia día o noche: % ganadas con la propia y con la contraria (la otra). */
  readonly batallas: number;
  readonly pctPropia: number | null;
  readonly pctContraria: number | null;
  /** Ventaja de luz en puntos: pctPropia − pctContraria; null sin duelos. */
  readonly ventaja: number | null;
  /** Derrotas con la contraria entre derrotas con la propia; null sin derrotas con la propia. */
  readonly cocienteDerrotas: number | null;
  /** Compañías crepusculares: % ganadas en el crepúsculo frente a la media de día y noche. */
  readonly crepusculares: {
    readonly batallas: number;
    readonly pctCrepusculo: number | null;
    readonly pctDiaNoche: number | null;
    readonly ventaja: number | null;
    readonly cocienteDerrotas: number | null;
  };
}

/** Métricas del duelo de luz (día frente a noche y crepúsculo frente a su media). */
export function metricasDuelo(duelos: readonly DueloResumido[]): MetricasDuelo {
  const otra = (l: Luz): Luz => (l === "dia" ? "noche" : "dia");
  const dn = duelos.filter(
    (d) =>
      d.propia !== "crepusculo" &&
      d.porLuz[d.propia] !== undefined &&
      d.porLuz[otra(d.propia)] !== undefined,
  );
  const gana = (xs: readonly DueloResumido[], luz: (d: DueloResumido) => Luz) =>
    xs.filter((d) => d.porLuz[luz(d)] === true).length;
  const pierde = (xs: readonly DueloResumido[], luz: (d: DueloResumido) => Luz) =>
    xs.filter((d) => d.porLuz[luz(d)] === false).length;
  const cociente = (a: number, b: number) => (b > 0 ? redondear(a / b, 2) : null);
  const pctPropia = porcentaje(
    gana(dn, (d) => d.propia),
    dn.length,
  );
  const pctContraria = porcentaje(
    gana(dn, (d) => otra(d.propia)),
    dn.length,
  );
  const cr = duelos.filter(
    (d) =>
      d.propia === "crepusculo" &&
      (["dia", "noche", "crepusculo"] as const).every((l) => d.porLuz[l] !== undefined),
  );
  const pctCrep = porcentaje(
    gana(cr, () => "crepusculo"),
    cr.length,
  );
  const pctDia = porcentaje(
    gana(cr, () => "dia"),
    cr.length,
  );
  const pctNoche = porcentaje(
    gana(cr, () => "noche"),
    cr.length,
  );
  const pctDiaNoche =
    pctDia === null || pctNoche === null ? null : redondear((pctDia + pctNoche) / 2);
  return {
    batallas: dn.length,
    pctPropia,
    pctContraria,
    ventaja:
      pctPropia === null || pctContraria === null ? null : redondear(pctPropia - pctContraria),
    cocienteDerrotas: cociente(
      pierde(dn, (d) => otra(d.propia)),
      pierde(dn, (d) => d.propia),
    ),
    crepusculares: {
      batallas: cr.length,
      pctCrepusculo: pctCrep,
      pctDiaNoche,
      ventaja: pctCrep === null || pctDiaNoche === null ? null : redondear(pctCrep - pctDiaNoche),
      cocienteDerrotas: cociente(
        (pierde(cr, () => "dia") + pierde(cr, () => "noche")) / 2,
        pierde(cr, () => "crepusculo"),
      ),
    },
  };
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
    /** Modo si la senda no llegó a crearse (si no, el de la senda). */
    readonly modo?: ModoInforme;
  },
  res: ResultadoSenda,
  duelos: readonly DueloResumido[] = [],
): ResumenSenda {
  const run = res.run;
  const ascension = run?.ascension ?? entrada.ascension ?? 0;
  const config = effectiveConfig(ctx, ascension);
  const plazo = run ? deadline(ctx, run) : config.reloj.plazo;
  const cronica = run?.cronica ?? [];
  const ultimoActo = config.actos.length;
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
  const elegidasDeRival: Record<string, number> = {};
  const ensenables = new Set(config.rivales.ensenables.map((e) => e.id));
  const ascensos: AscensoResumido[] = [];
  const plazas: { reloj: number; precio: number; lugar: "mercado" | "campamento" }[] = [];
  const muertesDetalle: ResumenSenda["muertesDetalle"][number][] = [];
  const gastos: Record<string, number> = {};
  let aflicciones = 0;
  let gasto = 0;
  let ingreso = 0;
  let caidas = 0;
  let cicatrices = 0;
  let muertes = 0;
  let reclutadas = 0;
  let perdida: string | null = null;
  let reloj = 0;
  let acto = 0;
  let paradas = 0;
  let ganadasHasta = 0;
  let encrucijadas = 0;
  let curaciones = 0;
  const cuentan = new Set(config.curaciones?.cuentan ?? []);
  // Batalla a la que se cargan las bajas que la siguen en la crónica (las emite su resolución).
  let ultima: { bajas: number } | null = null;
  const jugadas = res.batallas;
  for (const e of cronica) {
    switch (e.tipo) {
      case "paradaVisitada":
        paradas += 1;
        if (e.tipoParada === "encrucijada") encrucijadas += 1;
        acto = Math.max(acto, run?.paradas[e.paradaId]?.acto ?? acto);
        ultima = null;
        break;
      case "relojAvanzado":
        reloj = e.reloj;
        break;
      case "batallaResuelta": {
        const p = run?.paradas[e.paradaId];
        const actoB = p?.acto ?? 1;
        const tipo: TipoBatalla =
          p?.tipo === "jefe" && actoB === ultimoActo
            ? "jefeFinal"
            : p?.tipo === "elite" || p?.tipo === "jefe"
              ? p.tipo
              : "batalla";
        const jugada = jugadas[batallas.length];
        const b = {
          paradaId: e.paradaId,
          acto: actoB,
          tipo,
          ut: e.ut,
          tramos: e.tramos,
          luz: e.luz,
          ganada: e.ganada,
          atascada: e.motivo === "atascada",
          conRecargo: e.reloj > plazo,
          asaltos: e.asaltos,
          unidadesRival: e.unidadesRival,
          plantillaId: e.plantillaId,
          participantes: e.participantes,
          desplegadas: jugada?.paradaId === e.paradaId ? jugada.desplegadas : [],
          bajas: 0,
          metricas: jugada?.paradaId === e.paradaId ? jugada.metricas : [],
          conSentencia: jugada?.paradaId === e.paradaId ? jugada.conSentencia : false,
        };
        batallas.push(b);
        ultima = b;
        if (e.ganada) ganadasHasta += 1;
        break;
      }
      case "descansoHecho":
        (e.descanso === "alto" || e.comoAlto ? altos : acampadas)[e.lugar] += 1;
        gasto += e.coste;
        ultima = null;
        break;
      case "provisionesCambiadas":
        if (e.cantidad > 0) ingreso += e.cantidad;
        else if (e.cantidad < 0) gastos[e.causa] = (gastos[e.causa] ?? 0) - e.cantidad;
        break;
      case "unidadCaida":
        caidas += 1;
        if (ultima) ultima.bajas += 1;
        break;
      case "cicatrizRecibida":
        cicatrices += 1;
        break;
      case "unidadMuerta":
        muertes += 1;
        if (ultima && e.causa === "muertePermanente") ultima.bajas += 1;
        muertesDetalle.push({
          unidad: e.unidad,
          paradaId: e.paradaId,
          numeroParada: numero(e.paradaId),
          causa: e.causa,
        });
        break;
      case "ascenso":
        ascensos.push({ unidad: e.unidad, rango: e.rango, batalla: ganadasHasta, acto });
        break;
      case "plazaComprada":
        plazas.push({ reloj, precio: e.precio, lugar: e.lugar });
        break;
      case "unidadReclutada":
        reclutadas += 1;
        break;
      case "malEncuentro":
        malos[e.origen] += 1;
        break;
      case "botinElegido":
        contar(botin, e.opcionId);
        if (cuentan.has(`botin.${e.opcionId}`)) curaciones += 1;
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
        if (cuentan.has("campamento") && e.accion !== "entrenar" && e.accion !== "seguir")
          curaciones += 1;
        break;
      case "afliccionRecibida":
        aflicciones += 1;
        break;
      case "ensenanzaAprendida":
        contar(ensenanzas, e.id);
        if (ensenables.has(e.id)) contar(elegidasDeRival, e.id);
        break;
      case "sendaTerminada":
        if (e.resultado === "derrota") perdida = e.paradaId;
        break;
      default:
        break;
    }
  }
  const final = batallas.at(-1);
  const vivas = run?.compania ?? [];
  const rangosTitulares = vivas
    .filter((u) => final?.participantes.includes(u.key) === true)
    .map((u) => u.rank);
  return {
    politica: entrada.politica,
    companyId: entrada.companyId,
    seed: entrada.seed,
    ascension,
    modo: run
      ? run.muertePermanente
        ? "permanente"
        : "clasico"
      : (entrada.modo ?? (config.modos.porDefecto === "permanente" ? "permanente" : "clasico")),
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
    encrucijadas,
    curaciones,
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
    ensenanzasDeRival: { ofrecidas: { ...(res.ofertasDeRival ?? {}) }, elegidas: elegidasDeRival },
    paradas,
    actoMaximo: acto,
    ascensos,
    plazas,
    reclutadas,
    muertesDetalle,
    gastos,
    sobrantes: run?.provisiones ?? 0,
    rangosTitulares,
    conHeroe: vivas.some((u) => u.rank >= config.compania.rangoHeroe),
    desbloqueos: run ? runUnlocks(ctx, run) : [],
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
  /** 10 (R2). Duelo de luz en élites y jefes: día frente a noche y, en las crepusculares, crepúsculo frente a la media. */
  readonly duelo: MetricasDuelo;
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
  /** 8 (v2). Tramos por batalla ganada, por acto. */
  readonly tramos: Readonly<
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
  /** 11 (v2). Progresión, plazas y reposición. */
  readonly progresion: {
    readonly ascensosPorGanada: number | null;
    readonly primerAscensoMediana: number | null;
    readonly ascensosPrimerActo: number | null;
    readonly rangoTitulares: number | null;
    readonly pctGanadasConHeroe: number | null;
    readonly plazasPorSenda: number | null;
    readonly reclutadasPorSenda: number | null;
    readonly bajasPorBatallaGanada: number | null;
    readonly pctNoParticipan: number | null;
    readonly sobrantesPorGanada: number | null;
    /** Provisiones gastadas por concepto, por senda. */
    readonly gastosPorSenda: Readonly<Record<string, number>>;
  };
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
    duelo: metricasDuelo(rs.flatMap((r) => r.duelos)),
    ensenanzasPorSenda: porSenda(totalEnsenanzas, n),
    ensenanzasDeLuzPorSenda: porSenda(deLuz, n),
    ensenanzas,
    ganadasSinDia: sinDia,
    pctGanadasSinDia: porcentaje(sinDia, n),
    atascadas,
    pctAtascadas: porcentaje(atascadas, batallas.length),
    conError: rs.filter((r) => r.error !== null).length,
    errores,
    tramos: Object.fromEntries(
      actos.map((a) => {
        const xs = batallas.filter((b) => b.acto === a && b.ganada).map((b) => b.tramos);
        return [
          String(a),
          { n: xs.length, p10: percentil(xs, 0.1), mediana: mediana(xs), p90: percentil(xs, 0.9) },
        ];
      }),
    ),
    progresion: progresion(rs),
  };
}

/** Sendas que pasaron del primer acto: visitaron una parada del acto 2 o más, o ganaron. */
const pasaPrimerActo = (r: ResumenSenda): boolean => r.actoMaximo > 1 || r.resultado === "victoria";

/** Métricas de progresión, plazas y reposición de unas sendas (apartado 11 y varios indicadores). */
function progresion(rs: readonly ResumenSenda[]): GrupoInforme["progresion"] {
  const ganadas = rs.filter((r) => r.resultado === "victoria");
  const pasan = rs.filter(pasaPrimerActo);
  // Solo las sendas que pasan el primer acto: con las que pierden pronto, la mediana se sesga hacia ascensos tempranos
  // (una senda que muere antes de ascender no aporta valor, y una que asciende pronto y muere, sí).
  const primeros = pasan.flatMap((r) => (r.ascensos[0] ? [r.ascensos[0].batalla] : []));
  const titulares = ganadas.flatMap((r) => r.rangosTitulares);
  const batallasGanadas = rs.flatMap((r) => r.batallas.filter((b) => b.ganada));
  const conDespliegue = rs.flatMap((r) => r.batallas.filter((b) => b.desplegadas.length > 0));
  const desplegadas = suma(conDespliegue.map((b) => b.desplegadas.length));
  const ociosas = suma(
    conDespliegue.map((b) => b.desplegadas.filter((k) => !b.participantes.includes(k)).length),
  );
  const gastos: Record<string, number> = {};
  for (const r of rs) sumarMapa(gastos, r.gastos);
  return {
    ascensosPorGanada: porSenda(suma(ganadas.map((r) => r.ascensos.length)), ganadas.length),
    primerAscensoMediana: mediana(primeros),
    ascensosPrimerActo: porSenda(
      suma(pasan.map((r) => r.ascensos.filter((a) => a.acto <= 1).length)),
      pasan.length,
    ),
    rangoTitulares: media(titulares),
    pctGanadasConHeroe: porcentaje(ganadas.filter((r) => r.conHeroe).length, ganadas.length),
    plazasPorSenda: porSenda(suma(rs.map((r) => r.plazas.length)), rs.length),
    reclutadasPorSenda: porSenda(suma(rs.map((r) => r.reclutadas)), rs.length),
    bajasPorBatallaGanada: porSenda(
      suma(batallasGanadas.map((b) => b.bajas)),
      batallasGanadas.length,
    ),
    pctNoParticipan: porcentaje(ociosas, desplegadas),
    sobrantesPorGanada: porSenda(suma(ganadas.map((r) => r.sobrantes)), ganadas.length),
    gastosPorSenda: Object.fromEntries(
      Object.entries(gastos)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, n]) => [k, redondear(n / Math.max(1, rs.length), 2)]),
    ),
  };
}

/** Una fila de la tabla de indicadores de ESP-010 §8.1 (DEC-074). */
export interface FilaIndicador {
  /** N.º del indicador en ESP-010 §8.1 (1 a 34). */
  readonly numero: number;
  readonly nombre: string;
  /** Objetivo del modo del informe (la columna «Modo clásico, si difiere» en el modo clásico). */
  readonly objetivo: string;
  /** Primer valor medido; null si no hay datos o no se mide en esta ronda. */
  readonly valor: number | null;
  /** Todos los valores del indicador (varios en el 6, 13, 14, 24, 26, 30 y 31); [] si no se mide. */
  readonly valores: readonly (number | null)[];
  /** Sufijo de los valores en el Markdown: " %", " días", " puntos" o "". */
  readonly unidad: string;
  /** Texto del valor medido cuando el número solo no lo explica (varios valores, «sin datos», «no medido…»). */
  readonly texto: string | null;
  /** null si no se mide en esta ronda o si el modo no tiene objetivo (el 19 con muerte permanente). */
  readonly cumple: boolean | null;
  /** false si el indicador aún no se mide en esta ronda (se mide desde R2 o R3). */
  readonly medido: boolean;
}

/** Dato vigilado (ESP-010 §8.1, tras la tabla): sin objetivo o con el objetivo de v1 que se mantiene. */
export interface DatoVigilado {
  readonly nombre: string;
  readonly objetivo: string | null;
  readonly valor: number | null;
  readonly unidad: string;
  readonly texto: string | null;
  /** null si no tiene objetivo. */
  readonly cumple: boolean | null;
}

interface Objetivo {
  readonly min?: number;
  readonly max?: number;
  /** El máximo no se alcanza («menos del …»). */
  readonly maxExclusivo?: boolean;
}

const cumpleRango = (valor: number | null, o: Objetivo): boolean =>
  valor !== null &&
  (o.min === undefined || valor >= o.min) &&
  (o.max === undefined || (o.maxExclusivo === true ? valor < o.max : valor <= o.max));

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

/** Indicadores que se miden en R1 (BRIEF-S §4, S1-03); el resto llega en R2 (S2-02 a S2-04) y R3. */
const MEDIDOS_R1: ReadonlySet<number> = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31,
]);
/** En R2 se miden todos salvo el 33 (efecto de cada ascensión), que mide R3 (S3-02). */
const NO_MEDIDOS_R2: ReadonlySet<number> = new Set([33]);
const medido = (ronda: 1 | 2 | 3, n: number): boolean =>
  ronda === 1 ? MEDIDOS_R1.has(n) : ronda === 2 ? !NO_MEDIDOS_R2.has(n) : true;

/** Objetivos de ESP-010 §8.1: texto y rangos por modo (null = sin objetivo en ese modo). */
interface DefIndicador {
  readonly numero: number;
  readonly nombre: string;
  readonly permanente: { readonly texto: string; readonly rangos: readonly (Objetivo | null)[] };
  /** Solo si difiere del de muerte permanente. */
  readonly clasico?: { readonly texto: string; readonly rangos: readonly (Objetivo | null)[] };
  readonly unidad: string;
  /** Sufijo de cada valor cuando difieren (24, 30). */
  readonly unidades?: readonly string[];
  /** Separador del texto con varios valores. */
  readonly sep?: string;
}
const r = (min?: number, max?: number, maxExclusivo?: boolean): Objetivo => ({
  ...(min !== undefined ? { min } : {}),
  ...(max !== undefined ? { max } : {}),
  ...(maxExclusivo ? { maxExclusivo } : {}),
});
const obj = (texto: string, ...rangos: (Objetivo | null)[]) => ({ texto, rangos });

/**
 * Los 34 indicadores de ESP-010 §8.1, en su orden (DEC-074), y el 35 de DEC-083. Los de «cauto» salvo que el nombre diga otra cosa. Los
 * objetivos del modo de muerte permanente de los indicadores 1, 2, 3, 22, 23, 24 y 30 son los rebajados de DEC-082; el
 * modo clásico conserva los de ESP-010 §8.1.
 */
export const INDICADORES: readonly DefIndicador[] = [
  {
    numero: 1,
    nombre: "Sendas ganadas por «cauto» (media de las compañías)",
    permanente: obj("7,5–15 %", r(7.5, 15)),
    clasico: obj("20–35 %", r(20, 35)),
    unidad: " %",
  },
  {
    numero: 2,
    nombre: "Sendas ganadas por «codicioso» (media de las compañías)",
    permanente: obj("7,5–17,5 %", r(7.5, 17.5)),
    clasico: obj("20–40 %", r(20, 40)),
    unidad: " %",
  },
  {
    numero: 3,
    nombre: "Sendas ganadas por «aleatorio» (media de las compañías)",
    permanente: obj("Menos del 1 %", r(undefined, 1, true)),
    clasico: obj("Menos del 2 %", r(undefined, 2, true)),
    unidad: " %",
  },
  {
    numero: 4,
    nombre: "Diferencia de sendas ganadas entre compañías iniciales («cauto»)",
    permanente: obj("12 puntos como máximo", r(undefined, 12)),
    unidad: " puntos",
  },
  // DEC-126 (ola 7, pendiente de Miki): objetivos reescalados a la senda larga (12 etapas por acto, unas 39 paradas
  // frente a 15). Con el triple de batallas, cada batalla debe ganarse más a menudo para que se gane la misma parte
  // de las sendas (5 y 6, élites); la parada de la derrota (7), las bajas por batalla (18) y los días (30) se
  // multiplican por la longitud. Los objetivos de antes están en tests/data/ola7-calibracion.md.
  {
    numero: 5,
    nombre: "Batallas normales ganadas",
    permanente: obj("95–98 %", r(95, 98)),
    unidad: " %",
  },
  {
    numero: 6,
    nombre: "Élites ganadas / jefes de acto ganados / jefe final ganado",
    permanente: obj("90–97 % / 75–88 % / 45–65 %", r(90, 97), r(75, 88), r(45, 65)), // DEC-126
    unidad: " %",
    sep: " / ",
  },
  {
    numero: 7,
    nombre: "Parada mediana de la derrota",
    permanente: obj("Entre la 21 y la 34", r(21, 34)), // DEC-126
    unidad: "",
  },
  {
    numero: 8,
    nombre: "Muertes por senda ganada",
    permanente: obj("1–3", r(1, 3)),
    clasico: obj("0,3–1,0", r(0.3, 1)),
    unidad: "",
  },
  {
    numero: 9,
    nombre: "Sendas ganadas sin ninguna muerte (% de las ganadas)",
    permanente: obj("10–30 %", r(10, 30)),
    clasico: obj("50–80 %", r(50, 80)),
    unidad: " %",
  },
  {
    numero: 10,
    nombre: "Unidades rivales por batalla, actos 1 / 2 / 3",
    permanente: obj("3–4 / 4–5 / 5–6", r(3, 4), r(4, 5), r(5, 6)),
    unidad: "",
    sep: " / ",
  },
  {
    numero: 11,
    nombre: "Batallas con superioridad numérica rival",
    permanente: obj("35–55 %", r(35, 55)),
    unidad: " %",
  },
  {
    numero: 12,
    nombre: "Coste rival entre coste desplegado",
    permanente: obj("0,55–0,75", r(0.55, 0.75)),
    unidad: "",
  },
  {
    numero: 13,
    nombre: "Duración de la batalla en UT (mediana; percentil 90)",
    permanente: obj("35–50; 80 como máximo", r(35, 50), r(undefined, 80)),
    unidad: "",
    sep: "; ",
  },
  {
    numero: 14,
    nombre: "Tramos gastados por batalla ganada (mediana; percentil 90)",
    permanente: obj("3–5; 8 como máximo", r(3, 5), r(undefined, 8)),
    unidad: "",
    sep: "; ",
  },
  { numero: 15, nombre: "Golpes por baja", permanente: obj("2,2 o más", r(2.2)), unidad: "" },
  {
    numero: 16,
    nombre: "Bajas de un solo golpe",
    permanente: obj("35 % como máximo", r(undefined, 35)),
    unidad: " %",
  },
  {
    numero: 17,
    nombre: "Gana quien causa la primera baja",
    permanente: obj("65 % como máximo", r(undefined, 65)),
    unidad: " %",
  },
  {
    numero: 18,
    nombre: "Bajas propias por batalla ganada (muertes, o caídas en el modo clásico)",
    permanente: obj("0,04–0,12", r(0.04, 0.12)), // DEC-126
    clasico: obj("0,2–0,45", r(0.2, 0.45)),
    unidad: "",
  },
  {
    numero: 19,
    nombre: "Cicatrices por senda ganada",
    permanente: obj("No aplica (solo por encuentros)", null),
    clasico: obj("1–3", r(1, 3)),
    unidad: "",
  },
  {
    numero: 20,
    nombre: "Unidades reclutadas por senda ganada",
    permanente: obj("1,5–3,5", r(1.5, 3.5)),
    clasico: obj("0,5–2", r(0.5, 2)),
    unidad: "",
  },
  {
    numero: 21,
    nombre: "Batalla del primer ascenso (mediana, sendas que pasan el primer acto)",
    permanente: obj("3–4", r(3, 4)),
    unidad: "",
  },
  {
    numero: 22,
    nombre: "Ascensos en el primer acto (sendas que lo pasan)",
    permanente: obj("1,4–2,8", r(1.4, 2.8)),
    clasico: obj("2–4", r(2, 4)),
    unidad: "",
  },
  {
    numero: 23,
    nombre: "Ascensos por senda ganada",
    permanente: obj("4,2–6,3", r(4.2, 6.3)),
    clasico: obj("6–9", r(6, 9)),
    unidad: "",
  },
  {
    numero: 24,
    nombre: "Rango medio final de las unidades titulares; sendas ganadas con héroe",
    permanente: obj("1,96–2,45; 7–21 %", r(1.96, 2.45), r(7, 21)),
    clasico: obj("2,8–3,5; 10–30 %", r(2.8, 3.5), r(10, 30)),
    unidad: "",
    unidades: ["", " %"],
    sep: "; ",
  },
  {
    numero: 25,
    nombre: "Unidades desplegadas que no participan (informativo)",
    permanente: obj("10 % como máximo", r(undefined, 10)),
    unidad: " %",
  },
  {
    numero: 26,
    nombre: "Sendas ganadas con al menos 1 plaza comprada; con las 3",
    permanente: obj("40–70 %; menos del 15 %", r(40, 70), r(undefined, 15, true)),
    unidad: " %",
    sep: "; ",
  },
  {
    numero: 27,
    nombre: "Diferencia de sendas ganadas entre «ancho» y «alto»",
    permanente: obj("10 puntos como máximo", r(undefined, 10)),
    unidad: " puntos",
  },
  {
    numero: 28,
    nombre: "Provisiones sin gastar al final de una senda ganada",
    permanente: obj("Menos de 40", r(undefined, 40, true)),
    unidad: "",
  },
  {
    numero: 29,
    nombre: "Provisiones gastadas en descansos (% del ingreso)",
    permanente: obj("10–20 %", r(10, 20)),
    unidad: " %",
  },
  {
    numero: 30,
    nombre: "Días que dura una senda ganada; ganadas antes del plazo",
    permanente: obj("6,5–9 días; 50–80 %", r(6.5, 9), r(50, 80)), // DEC-126
    clasico: obj("6,5–9 días; 50–70 %", r(6.5, 9), r(50, 70)),
    unidad: "",
    unidades: [" días", " %"],
    sep: "; ",
  },
  {
    numero: 31,
    nombre: "Batallas por luz: crepúsculo / día / noche",
    permanente: obj("35–55 % / 25–45 % / 10–25 %", r(35, 55), r(25, 45), r(10, 25)),
    unidad: " %",
    sep: " / ",
  },
  {
    numero: 32,
    nombre:
      "Ventaja de luz en élites y jefes (duelo de luz); ventaja de las compañías crepusculares",
    permanente: obj("8–15 puntos; 4–8 puntos", r(8, 15), r(4, 8)),
    unidad: " puntos",
    sep: "; ",
  },
  {
    numero: 33,
    nombre:
      "Efecto de cada ascensión sobre las sendas ganadas (de la 1 a la 7, frente a la anterior)",
    permanente: obj("De −2 a −8 puntos cada una", ...Array.from({ length: 7 }, () => r(-8, -2))),
    unidad: "",
    unidades: ["", "", "", "", "", "", " puntos"],
    sep: " / ",
  },
  {
    numero: 34,
    nombre: "Hito de Los Noctámbulos con «nocturno» (% de sus sendas ganadas)",
    permanente: obj("5–20 %", r(5, 20)),
    unidad: " %",
  },
  // DEC-083: indicador nuevo, con el mismo objetivo en los dos modos.
  {
    numero: 35,
    nombre: "Golpes por baja propia (mediana); bajas propias de un solo golpe",
    permanente: obj("2 o más; 35 % como máximo", r(2), r(undefined, 35)),
    unidad: "",
    unidades: ["", " %"],
    sep: "; ",
  },
];

/** Fila de un indicador con sus valores medidos, en el modo del informe. */
function filaDe(
  def: DefIndicador,
  modo: ModoInforme,
  valores: readonly (number | null)[],
): FilaIndicador {
  const o = modo === "clasico" && def.clasico ? def.clasico : def.permanente;
  const conObjetivo = o.rangos.some((x) => x !== null);
  const cumple = conObjetivo
    ? o.rangos.every((rango, i) => rango === null || cumpleRango(valores[i] ?? null, rango))
    : null;
  const varios = valores.length > 1;
  const sinDatos = valores.every((x) => x === null);
  return {
    numero: def.numero,
    nombre: def.nombre,
    objetivo: o.texto,
    valor: valores[0] ?? null,
    valores,
    unidad: def.unidad,
    texto: sinDatos
      ? "sin datos"
      : varios
        ? valores.map((x, i) => v(x, def.unidades?.[i] ?? def.unidad)).join(def.sep ?? " / ")
        : null,
    cumple,
    medido: true,
  };
}

const noMedido = (def: DefIndicador, modo: ModoInforme, ronda: number): FilaIndicador => ({
  numero: def.numero,
  nombre: def.nombre,
  objetivo: (modo === "clasico" && def.clasico ? def.clasico : def.permanente).texto,
  valor: null,
  valores: [],
  unidad: def.unidad,
  texto: `no medido en R${ronda}`,
  cumple: null,
  medido: false,
});

/** Grupos y resúmenes con los que se miden los indicadores: ascensión 0 y, en R3, las compañías iniciales. */
function base(
  ronda: 1 | 2 | 3,
  grupos: readonly GrupoInforme[],
  resumenes: readonly ResumenSenda[],
  config: SendaConfig,
): { readonly grupos: readonly GrupoInforme[]; readonly resumenes: readonly ResumenSenda[] } {
  const iniciales = new Set(
    config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id),
  );
  const enBase = (x: { readonly ascension: number; readonly companyId: string }) =>
    x.ascension === 0 && (ronda < 3 || iniciales.has(x.companyId));
  return { grupos: grupos.filter(enBase), resumenes: resumenes.filter(enBase) };
}

/** Los 34 indicadores de ESP-010 §8.1 (DEC-074) y el 35 (DEC-083) en el modo del informe; los que aún no se miden, «no medido». */
function indicadores(
  ronda: 1 | 2 | 3,
  modo: ModoInforme,
  gruposTodos: readonly GrupoInforme[],
  resumenesTodos: readonly ResumenSenda[],
  config: SendaConfig,
): FilaIndicador[] {
  const { grupos, resumenes } = base(ronda, gruposTodos, resumenesTodos, config);
  const mediaGanadas = (p: string) => mediaPct(grupos.filter((g) => g.politica === p));
  const rc = resumenes.filter((x) => x.politica === "cauto");
  const rcg = rc.filter((x) => x.resultado === "victoria");
  const batallas = rc.flatMap((x) => x.batallas);
  const ganadasDe = (t: TipoBatalla) => {
    const bs = batallas.filter((b) => b.tipo === t);
    return porcentaje(bs.filter((b) => b.ganada).length, bs.length);
  };
  const pcts = grupos
    .filter((g) => g.politica === "cauto")
    .flatMap((g) => (g.pctGanadas === null ? [] : [g.pctGanadas]));
  const ut = batallas.map((b) => b.ut);
  const tramos = batallas.filter((b) => b.ganada).map((b) => b.tramos);
  const prog = progresion(rc);
  const duelo = metricasDuelo(rc.flatMap((x) => x.duelos));
  const rng = resumenes.filter((x) => x.politica === "nocturno" && x.resultado === "victoria");
  const plazasMax = config.compania.plazasMax - config.compania.plazasIniciales;
  const porLuz = (l: Luz) =>
    porcentaje(batallas.filter((b) => b.luz === l).length, batallas.length);
  const valores: Readonly<Record<number, readonly (number | null)[]>> = {
    1: [mediaGanadas("cauto")],
    2: [mediaGanadas("codicioso")],
    3: [mediaGanadas("aleatorio")],
    4: [pcts.length > 0 ? redondear(Math.max(...pcts) - Math.min(...pcts)) : null],
    5: [ganadasDe("batalla")],
    6: [ganadasDe("elite"), ganadasDe("jefe"), ganadasDe("jefeFinal")],
    7: [mediana(rc.flatMap((x) => (x.numeroParada === null ? [] : [x.numeroParada])))],
    8: [porSenda(suma(rcg.map((x) => x.muertes)), rcg.length)],
    9: [porcentaje(rcg.filter((x) => x.muertes === 0).length, rcg.length)],
    13: [mediana(ut), percentil(ut, 0.9)],
    14: [mediana(tramos), percentil(tramos, 0.9)],
    18: [prog.bajasPorBatallaGanada],
    19: [porSenda(suma(rcg.map((x) => x.cicatrices)), rcg.length)],
    20: [porSenda(suma(rcg.map((x) => x.reclutadas)), rcg.length)],
    21: [prog.primerAscensoMediana],
    22: [prog.ascensosPrimerActo],
    23: [prog.ascensosPorGanada],
    24: [prog.rangoTitulares, prog.pctGanadasConHeroe],
    25: [prog.pctNoParticipan],
    26: [
      porcentaje(rcg.filter((x) => x.plazas.length >= 1).length, rcg.length),
      porcentaje(rcg.filter((x) => x.plazas.length >= plazasMax).length, rcg.length),
    ],
    28: [porSenda(suma(rcg.map((x) => x.sobrantes)), rcg.length)],
    29: [porcentaje(suma(rc.map((x) => x.gastoDescansos)), suma(rc.map((x) => x.ingreso)))],
    30: [
      media(rcg.map((x) => x.dias)),
      porcentaje(rcg.filter((x) => x.relojFinal <= x.plazo).length, rcg.length),
    ],
    31: [porLuz("crepusculo"), porLuz("dia"), porLuz("noche")],
    ...indicadoresDeCombate(batallas, config),
    27: [
      mediaGanadas("ancho") === null || mediaGanadas("alto") === null
        ? null
        : redondear(Math.abs((mediaGanadas("ancho") ?? 0) - (mediaGanadas("alto") ?? 0))),
    ],
    32: [duelo.ventaja, duelo.crepusculares.ventaja],
    33: efectoAscensiones(gruposTodos, config),
    34: [porcentaje(rng.filter((x) => hitoNoctambulos(config, x)).length, rng.length)],
  };
  return INDICADORES.map((def) => {
    const vs = valores[def.numero];
    return medido(ronda, def.numero) && vs ? filaDe(def, modo, vs) : noMedido(def, modo, ronda);
  });
}

/**
 * Indicador 33 (R3, S3-02): por cada ascensión de `config.ascensiones`, en orden, la diferencia en puntos entre las
 * sendas ganadas por «cauto» (media de las compañías iniciales) en esa ascensión y en la anterior; null si falta una.
 */
function efectoAscensiones(
  grupos: readonly GrupoInforme[],
  config: SendaConfig,
): readonly (number | null)[] {
  const iniciales = new Set(
    config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id),
  );
  const ganadas = (a: number) =>
    mediaPct(
      grupos.filter(
        (g) => g.politica === "cauto" && g.ascension === a && iniciales.has(g.companyId),
      ),
    );
  return config.ascensiones
    .map((a) => a.nivel)
    .sort((a, b) => a - b)
    .map((n) => {
      const x = ganadas(n);
      const antes = ganadas(n - 1);
      return x === null || antes === null ? null : redondear(x - antes);
    });
}

/** Ids de los desbloqueos del hito de Los Noctámbulos (los que piden batallas ganadas con ciertas luces). */
const idsNoctambulos = (config: SendaConfig): readonly string[] =>
  config.desbloqueos
    .filter((d) => d.hito.kind === "victoria" && d.hito.batallasConLuz !== undefined)
    .map((d) => d.id);

/** ¿Consiguió la senda el hito de Los Noctámbulos? (`runUnlocks`, anotado en el resumen). */
const hitoNoctambulos = (config: SendaConfig, r: ResumenSenda): boolean =>
  idsNoctambulos(config).some((id) => r.desbloqueos.includes(id));

/**
 * Indicadores de combate (10, 11, 12, 15, 16 y 17) de las batallas con métricas por asalto (de runSenda). 10: media de
 * unidades rivales por asalto, por acto; 11: % de batallas con algún asalto con más rivales que desplegadas; 12: media
 * por batalla del coste rival entre el desplegado (suma de sus asaltos); 15: golpes recibidos por baja; 16: % de bajas
 * de un solo golpe; 17: % de batallas con alguna baja que gana el bando que causa la primera.
 */
function indicadoresDeCombate(
  batallas: readonly BatallaResumida[],
  config: SendaConfig,
): Readonly<Record<number, readonly (number | null)[]>> {
  const con = batallas.filter((b) => b.metricas.length > 0);
  const asaltos = con.flatMap((b) => b.metricas.map((m) => ({ b, m })));
  const porActo = (acto: number) => {
    const xs = asaltos.filter((x) => x.b.acto === acto).map((x) => x.m.rivales);
    return xs.length > 0 ? redondear(suma(xs) / xs.length, 2) : null;
  };
  const ratios = con.flatMap((b) => {
    const propio = suma(b.metricas.map((m) => m.costePropio));
    return propio > 0 ? [suma(b.metricas.map((m) => m.costeRival)) / propio] : [];
  });
  const bajas = suma(asaltos.map((x) => x.m.bajas));
  const propias = asaltos.flatMap((x) => x.m.golpesBajasPropias);
  const conPrimera = con.flatMap((b) => {
    const m = b.metricas.find((x) => x.primeraBaja !== null);
    return m ? [{ b, primera: m.primeraBaja }] : [];
  });
  const ganaQuienEmpieza = conPrimera.filter((x) => (x.primera === "B") === x.b.ganada).length;
  return {
    10: config.actos.map((_, i) => porActo(i + 1)),
    11: [
      porcentaje(
        con.filter((b) => b.metricas.some((m) => m.rivales > m.propias)).length,
        con.length,
      ),
    ],
    12: [ratios.length > 0 ? redondear(suma(ratios) / ratios.length, 2) : null],
    15: [bajas > 0 ? redondear(suma(asaltos.map((x) => x.m.golpesBajas)) / bajas, 2) : null],
    16: [porcentaje(suma(asaltos.map((x) => x.m.bajasUnGolpe)), bajas)],
    17: [porcentaje(ganaQuienEmpieza, conPrimera.length)],
    35: [mediana(propias), porcentaje(propias.filter((g) => g === 1).length, propias.length)],
  };
}

/** Datos vigilados: duración de una senda ganada (lo más cercano que da el simulador), atascadas y los de v1. */
function vigilados(
  ronda: 1 | 2 | 3,
  gruposTodos: readonly GrupoInforme[],
  resumenesTodos: readonly ResumenSenda[],
  config: SendaConfig,
): DatoVigilado[] {
  const { grupos, resumenes } = base(ronda, gruposTodos, resumenesTodos, config);
  const rc = resumenes.filter((x) => x.politica === "cauto");
  const rcg = rc.filter((x) => x.resultado === "victoria");
  const dato = (
    nombre: string,
    valor: number | null,
    unidad = "",
    objetivo: string | null = null,
    rango: Objetivo | null = null,
    texto: string | null = null,
  ): DatoVigilado => ({
    nombre,
    objetivo,
    valor,
    unidad,
    texto,
    cumple: rango === null ? null : cumpleRango(valor, rango),
  });
  const reparto = repartoBotin(
    opcionesDeBotin(config),
    grupos
      .filter((g) => g.politica === "codicioso")
      .reduce<Record<string, number>>((m, g) => {
        sumarMapa(m, g.botin);
        return m;
      }, {}),
  ).filter((x) => x.pct !== null);
  const mas = reparto.reduce<(typeof reparto)[number] | undefined>(
    (m, x) => (m === undefined || (x.pct ?? 0) > (m.pct ?? 0) ? x : m),
    undefined,
  );
  const menos = reparto.reduce<(typeof reparto)[number] | undefined>(
    (m, x) => (m === undefined || (x.pct ?? 0) < (m.pct ?? 0) ? x : m),
    undefined,
  );
  return [
    dato(
      "Paradas recorridas por senda ganada («cauto»)",
      porSenda(suma(rcg.map((x) => x.paradas)), rcg.length),
    ),
    dato(
      "Batallas por senda ganada («cauto»)",
      porSenda(suma(rcg.map((x) => x.batallas.length)), rcg.length),
    ),
    dato(
      "UT de batalla totales por senda ganada («cauto»)",
      porSenda(suma(rcg.map((x) => suma(x.batallas.map((b) => b.ut)))), rcg.length),
    ),
    dato(
      "Batallas atascadas (todas las políticas)",
      porcentaje(
        suma(gruposTodos.map((g) => g.atascadas)),
        suma(gruposTodos.map((g) => g.batallas)),
      ),
      " %",
      "Menos del 1 %",
      r(undefined, 1, true),
    ),
    dato(
      "Malos encuentros por senda («cauto»)",
      porSenda(
        suma(rc.map((x) => x.malosEncuentros.marcha + x.malosEncuentros.acampada)),
        rc.length,
      ),
      // DEC-130: los encuentros son el castigo de la noche; su frecuencia la deciden la marcha nocturna y la
      // acampada al raso, no un objetivo por acto. En la senda larga se vigilan sin objetivo (antes, 1–3).
    ),
    // Ola 7 (DEC-123, DEC-124): estructura por acto de las sendas ganadas (tres actos completos).
    dato(
      "Combates por acto en las sendas ganadas («cauto»)",
      porSenda(suma(rcg.map((x) => x.batallas.length)), rcg.length * config.actos.length),
    ),
    dato(
      "Encrucijadas por acto en las sendas ganadas («cauto»)",
      porSenda(suma(rcg.map((x) => x.encrucijadas ?? 0)), rcg.length * config.actos.length),
    ),
    dato(
      "Malos encuentros por acto en las sendas ganadas («cauto»)",
      porSenda(
        suma(rcg.map((x) => x.malosEncuentros.marcha + x.malosEncuentros.acampada)),
        rcg.length * config.actos.length,
      ),
    ),
    dato(
      "Curaciones que cuentan por acto en las sendas ganadas («cauto»)",
      porSenda(suma(rcg.map((x) => x.curaciones ?? 0)), rcg.length * config.actos.length),
      "",
      config.curaciones ? `${config.curaciones.maxPorActo} como máximo` : null,
      config.curaciones ? r(undefined, config.curaciones.maxPorActo) : null,
    ),
    dato(
      "Días perfectos por senda ganada («cauto»)",
      porSenda(suma(rcg.map((x) => x.diasPerfectos)), rcg.length),
      "",
      "1,3–3,1", // DEC-126: 0,5–1,2 × la longitud de la senda
      r(1.3, 3.1),
    ),
    ...vigiladosR2(ronda, rc, config, dato),
    {
      nombre: "Opción de botín más y menos elegida por «codicioso»",
      objetivo: "Ninguna por encima del 45 % ni por debajo del 8 %",
      valor: mas?.pct ?? null,
      unidad: " %",
      texto:
        mas && menos
          ? `máx. ${mas.id} ${v(mas.pct, " %")} · mín. ${menos.id} ${v(menos.pct, " %")}`
          : null,
      cumple:
        mas !== undefined && menos !== undefined && (mas.pct ?? 0) <= 45 && (menos.pct ?? 0) >= 8,
    },
  ];
}

/**
 * Datos vigilados de R2 (ESP-010 §8.1, tras la tabla, y §4.3): reparto de plantillas de encuentro (ninguna por encima
 * del 30 % ni por debajo del 3 % de las batallas de su acto y tipo, contando las válidas que no salen) y los tres topes
 * de «Sentencia». Con «cauto». En R1, ninguno.
 */
function vigiladosR2(
  ronda: 1 | 2 | 3,
  rc: readonly ResumenSenda[],
  config: SendaConfig,
  dato: (
    nombre: string,
    valor: number | null,
    unidad?: string,
    objetivo?: string | null,
    rango?: Objetivo | null,
    texto?: string | null,
  ) => DatoVigilado,
): DatoVigilado[] {
  if (ronda < 2) return [];
  const batallas = rc.flatMap((x) => x.batallas);
  const reparto = repartoPlantillas(batallas, config);
  const max = reparto.reduce<(typeof reparto)[number] | undefined>(
    (m, x) => (m === undefined || x.pct > m.pct ? x : m),
    undefined,
  );
  const min = reparto.reduce<(typeof reparto)[number] | undefined>(
    (m, x) => (m === undefined || x.pct < m.pct ? x : m),
    undefined,
  );
  const etiqueta = (x: (typeof reparto)[number]) =>
    `${x.plantillaId} (acto ${x.acto}) ${v(x.pct, " %")}`;
  const derrotas = batallas.filter((b) => !b.ganada);
  const muertes = suma(rc.map((x) => x.muertesDetalle.length));
  const porSentencia = suma(batallas.flatMap((b) => b.metricas.map((m) => m.muertesSentencia)));
  const primeraSentencia = derrotas.filter(
    (b) => b.metricas.find((m) => m.primeraBaja !== null)?.primeraBajaSentencia === true,
  ).length;
  // Enseñanzas de rival (R3, S3-04 (c); ESP-010 §4.9): uso por pieza ofrecida y ventaja de las sendas con alguna.
  const er = metricasEnsenanzasDeRival(rc, config);
  const ofrecidas = er.porPieza.filter((x) => x.pct !== null);
  const pieza = (x: (typeof ofrecidas)[number] | undefined) =>
    x ? `${x.id} ${v(x.pct, " %")} (${x.elegidas} de ${x.ofrecidas})` : "—";
  const masUsada = ofrecidas.reduce<(typeof ofrecidas)[number] | undefined>(
    (m, x) => (m === undefined || (x.pct ?? 0) > (m.pct ?? 0) ? x : m),
    undefined,
  );
  const menosUsada = ofrecidas.reduce<(typeof ofrecidas)[number] | undefined>(
    (m, x) => (m === undefined || (x.pct ?? 0) < (m.pct ?? 0) ? x : m),
    undefined,
  );
  const sinOfertas = er.porPieza.filter((x) => x.pct === null).length;
  return [
    {
      nombre: "Reparto de plantillas de encuentro por acto y tipo (máx.; mín.)",
      objetivo: "Ninguna por encima del 30 % ni por debajo del 3 %",
      valor: max?.pct ?? null,
      unidad: " %",
      texto: max && min ? `máx. ${etiqueta(max)} · mín. ${etiqueta(min)}` : null,
      cumple: max !== undefined && min !== undefined && max.pct <= 30 && min.pct >= 3,
    },
    dato(
      "Batallas con alguna portadora de «Sentencia»",
      porcentaje(batallas.filter((b) => b.conSentencia).length, batallas.length),
      " %",
      "15 % como máximo",
      r(undefined, 15),
    ),
    dato(
      "Muertes por «Sentencia» (% de las muertes)",
      porcentaje(porSentencia, muertes),
      " %",
      "10 % como máximo",
      r(undefined, 10),
    ),
    dato(
      "Batallas perdidas en las que «Sentencia» causó la primera baja (% de las derrotas)",
      porcentaje(primeraSentencia, derrotas.length),
      " %",
      "5 % como máximo",
      r(undefined, 5),
    ),
    {
      nombre: "Enseñanzas de rival: elegidas sobre ofrecidas, por pieza (máx.; mín.)",
      objetivo: "Ninguna por encima del 35 % ni por debajo del 5 %",
      valor: masUsada?.pct ?? null,
      unidad: " %",
      texto: masUsada
        ? `máx. ${pieza(masUsada)} · mín. ${pieza(menosUsada)}${sinOfertas > 0 ? ` · ${sinOfertas} sin ofertas` : ""}`
        : "sin datos",
      cumple:
        ofrecidas.length > 0 && ofrecidas.every((x) => (x.pct ?? 0) >= 5 && (x.pct ?? 0) <= 35),
    },
    dato(
      "Ventaja de las sendas con alguna enseñanza de rival (puntos de sendas ganadas)",
      er.ventaja,
      " puntos",
      "8 puntos como máximo",
      r(undefined, 8),
      er.ventaja === null
        ? null
        : `${v(er.ventaja, " puntos")} (con: ${v(er.ganadasCon, " %")}; sin: ${v(er.ganadasSin, " %")})`,
    ),
  ];
}

/** Métrica de enseñanzas de rival (R3, S3-04 (c); ESP-010 §4.9). */
export interface MetricasEnsenanzasDeRival {
  /** Por pieza de `rivales.ensenables`, en su orden: veces ofrecida y elegida, y % elegidas (null sin ofertas). */
  readonly porPieza: readonly {
    readonly id: string;
    readonly ofrecidas: number;
    readonly elegidas: number;
    readonly pct: number | null;
  }[];
  /** % de sendas ganadas con alguna enseñanza de rival elegida y sin ninguna; ventaja en puntos (null sin datos). */
  readonly ganadasCon: number | null;
  readonly ganadasSin: number | null;
  readonly ventaja: number | null;
}

export function metricasEnsenanzasDeRival(
  rs: readonly ResumenSenda[],
  config: SendaConfig,
): MetricasEnsenanzasDeRival {
  const porPieza = config.rivales.ensenables.map(({ id }) => {
    const ofrecidas = suma(rs.map((x) => x.ensenanzasDeRival.ofrecidas[id] ?? 0));
    const elegidas = suma(rs.map((x) => x.ensenanzasDeRival.elegidas[id] ?? 0));
    return { id, ofrecidas, elegidas, pct: porcentaje(elegidas, ofrecidas) };
  });
  const alguna = (x: ResumenSenda) =>
    Object.values(x.ensenanzasDeRival.elegidas).some((n) => n > 0);
  const ganadas = (xs: readonly ResumenSenda[]) =>
    porcentaje(xs.filter((x) => x.resultado === "victoria").length, xs.length);
  const con = rs.filter(alguna);
  const ganadasCon = ganadas(con);
  const ganadasSin = ganadas(rs.filter((x) => !alguna(x)));
  return {
    porPieza,
    ganadasCon,
    ganadasSin,
    ventaja: ganadasCon === null || ganadasSin === null ? null : redondear(ganadasCon - ganadasSin),
  };
}

/**
 * Reparto de plantillas: % de las batallas normales y de élite de cada acto que salen de cada plantilla válida para ese
 * acto y tipo (peso mayor que 0), incluidas las que no salen (0 %). Solo actos y tipos con batallas.
 */
export function repartoPlantillas(
  batallas: readonly BatallaResumida[],
  config: SendaConfig,
): readonly { readonly acto: number; readonly plantillaId: string; readonly pct: number }[] {
  const out: { acto: number; plantillaId: string; pct: number }[] = [];
  for (const tipo of ["batalla", "elite"] as const) {
    for (let acto = 1; acto <= config.actos.length; acto++) {
      const bs = batallas.filter((b) => b.tipo === tipo && b.acto === acto);
      if (bs.length === 0) continue;
      for (const t of config.rivales.plantillas) {
        if (t.tipo !== tipo || t.peso <= 0 || !t.actos.includes(acto)) continue;
        const n = bs.filter((b) => b.plantillaId === t.id).length;
        out.push({ acto, plantillaId: t.id, pct: porcentaje(n, bs.length) ?? 0 });
      }
    }
  }
  return out;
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
    readonly umbrales: Readonly<Record<string, number>>;
    readonly experienciaPorBatalla: number;
  };
  readonly sendas: number;
  readonly grupos: readonly GrupoInforme[];
  /** Los 34 indicadores de ESP-010 §8.1 y el 35 de DEC-083, en su orden, con el objetivo del modo del informe. */
  readonly tablaFinal: readonly FilaIndicador[];
  /** Datos vigilados (sin objetivo, o con el de v1 que se mantiene). */
  readonly vigilados: readonly DatoVigilado[];
  /** Ids de las opciones de `botin.tabla` que se ofrecen (peso > 0), para el reparto del botín. */
  readonly botinOpciones: readonly string[];
  /** Compañías iniciales (sin desbloqueo), con las que se miden los indicadores en R3. */
  readonly companiasIniciales: readonly string[];
  /** Enseñanzas de rival por política (R3, S3-04 (c)), con las sendas de la base de los indicadores. */
  readonly ensenanzasDeRival: Readonly<Record<string, MetricasEnsenanzasDeRival>>;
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
      umbrales: c.experiencia.umbrales,
      experienciaPorBatalla: c.experiencia.porBatalla,
    },
    sendas: resumenes.length,
    grupos,
    tablaFinal: indicadores(opts.ronda, opts.modo ?? "permanente", grupos, resumenes, opts.config),
    vigilados: vigilados(opts.ronda, grupos, resumenes, opts.config),
    botinOpciones: opcionesDeBotin(c),
    companiasIniciales: c.companias.filter((x) => x.desbloqueo === undefined).map((x) => x.id),
    ensenanzasDeRival: Object.fromEntries(
      [...new Set(grupos.map((g) => g.politica))].map((p) => [
        p,
        metricasEnsenanzasDeRival(
          base(opts.ronda, grupos, resumenes, c).resumenes.filter((x) => x.politica === p),
          c,
        ),
      ]),
    ),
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

const resultado = (f: { readonly cumple: boolean | null; readonly medido?: boolean }): string =>
  f.medido === false
    ? "no medido"
    : f.cumple === null
      ? "sin objetivo"
      : f.cumple
        ? "cumple"
        : "no cumple";

/** Tabla final (apartado 12) en Markdown: los 34 indicadores y el 35; es la que el simulador muestra por consola. */
export function tablaFinalMarkdown(informe: InformeSenda): string {
  return tabla(
    ["N.º", "Indicador", "Objetivo", "Medido", "Resultado"],
    informe.tablaFinal.map((f) => [
      String(f.numero),
      f.nombre,
      f.objetivo,
      f.texto ?? v(f.valor, f.unidad),
      resultado(f),
    ]),
  );
}

const MODO_NOMBRE: Readonly<Record<ModoInforme, string>> = {
  permanente: "modo con muerte permanente",
  clasico: "modo clásico (sin muerte permanente)",
};

/**
 * Informe en Markdown de un modo: apartados 1 a 13 (el 10 con el duelo de luz desde R2) y, en R3, el 14 con las
 * ascensiones, las compañías desbloqueables, las enseñanzas y el hito de «Los Noctámbulos».
 */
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
    `# Informe de balance de La Senda v2 — R${informe.ronda}, ${MODO_NOMBRE[informe.modo]} (${informe.fecha})`,
    `Configuración: ${c.utPorTramo} UT por tramo · plazo en el tramo ${c.plazo} · marchas de ${c.marchas.join("/")} tramos · experiencia ${c.experienciaPorBatalla} por batalla y umbrales ${Object.values(c.umbrales).join("/")} · presupuesto rival ${c.presupuestoBase} + ${c.presupuestoPorParada} por parada · ${informe.sendas} sendas en total.`,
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
  {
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
    "## 8. UT y tramos por batalla",
    "UT de todas las batallas; tramos de las ganadas (una derrota no avanza el reloj).",
    tabla(
      [
        ...cab,
        "Acto",
        "Batallas",
        "UT p10",
        "UT mediana",
        "UT p90",
        "Ganadas",
        "Tramos p10",
        "Tramos mediana",
        "Tramos p90",
      ],
      g.flatMap((x) =>
        actos.map((a) => {
          const u = x.ut[a];
          const t = x.tramos[a];
          return [
            ...id(x),
            a,
            String(u?.n ?? 0),
            v(u?.p10 ?? null),
            v(u?.mediana ?? null),
            v(u?.p90 ?? null),
            String(t?.n ?? 0),
            v(t?.p10 ?? null),
            v(t?.mediana ?? null),
            v(t?.p90 ?? null),
          ];
        }),
      ),
    ),
  );
  {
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
          `Compañías con \`lucesDe().diferencia\` de ${DUELO_DIFERENCIA_MIN} o más, jugadas por «cauto»: el primer asalto de cada élite y de cada jefe se rejuega de día y de noche (mismo rival y misma semilla) y, si la luz propia es el crepúsculo, también en el crepúsculo. Ventaja en puntos de victorias y cociente de derrotas (contraria entre propia; en las crepusculares, media de día y noche entre crepúsculo).`,
          tabla(
            [
              ...cab,
              "Batallas rejugadas (día/noche)",
              "Ganadas con la luz propia",
              "Ganadas con la contraria",
              "Ventaja (puntos)",
              "Cociente de derrotas",
              "Batallas rejugadas (crepusculares)",
              "Ganadas en el crepúsculo",
              "Ganadas de día y de noche (media)",
              "Ventaja crepuscular (puntos)",
              "Cociente de derrotas (crepusculares)",
            ],
            g
              .filter((x) => x.duelo.batallas + x.duelo.crepusculares.batallas > 0)
              .map((x) => {
                const d = x.duelo;
                const c = d.crepusculares;
                return [
                  ...id(x),
                  String(d.batallas),
                  v(d.pctPropia, " %"),
                  v(d.pctContraria, " %"),
                  v(d.ventaja),
                  v(d.cocienteDerrotas),
                  String(c.batallas),
                  v(c.pctCrepusculo, " %"),
                  v(c.pctDiaNoche, " %"),
                  v(c.ventaja),
                  v(c.cocienteDerrotas),
                ];
              }),
          ),
        ]
      : []),
    "## 11. Progresión, plazas y reposición",
    "Ascensos (la «batalla» es el número de batallas ganadas al ascender), plazas compradas, reclutas, bajas propias, participación y provisiones. Por senda salvo que diga otra cosa.",
    tabla(
      [
        ...cab,
        "Ascensos por senda ganada",
        "Batalla del primer ascenso (mediana; sendas que pasan el primer acto)",
        "Ascensos en el primer acto",
        "Rango de las titulares (ganadas)",
        "Ganadas con héroe",
        "Plazas compradas",
        "Reclutadas",
        "Bajas por batalla ganada",
        "Desplegadas que no participan",
        "Provisiones sobrantes (ganadas)",
      ],
      g.map((x) => {
        const p = x.progresion;
        return [
          ...id(x),
          v(p.ascensosPorGanada),
          v(p.primerAscensoMediana),
          v(p.ascensosPrimerActo),
          v(p.rangoTitulares),
          v(p.pctGanadasConHeroe, " %"),
          v(p.plazasPorSenda),
          v(p.reclutadasPorSenda),
          v(p.bajasPorBatallaGanada),
          v(p.pctNoParticipan, " %"),
          v(p.sobrantesPorGanada),
        ];
      }),
    ),
    "### Provisiones gastadas por concepto",
    "Por senda (causa de las `provisionesCambiadas` negativas).",
    tabla(
      [...cab, "Gasto por concepto"],
      g.map((x) => [
        ...id(x),
        Object.entries(x.progresion.gastosPorSenda)
          .map(([k, n]) => `${k}: ${v(n)}`)
          .join(" · ") || "—",
      ]),
    ),
    "## 12. Tabla final",
    `Los 34 indicadores de ESP-010 §8.1 y el 35 de DEC-083 con el objetivo del ${MODO_NOMBRE[informe.modo]}, medidos en la ascensión 0${r3 ? ` con las compañías iniciales (${informe.companiasIniciales.join(", ")})` : " con las compañías iniciales"}. Son de «cauto» salvo que el nombre diga otra cosa. «No medido»: llega en una ronda posterior (R2 o R3).`,
    tablaFinalMarkdown(informe),
    "## 13. Datos vigilados",
    "La duración de una senda ganada (paradas, batallas y UT) es lo más cercano a su duración real que puede dar el simulador; las batallas atascadas, con todas las sendas.",
    tabla(
      ["Dato", "Objetivo", "Medido", "Resultado"],
      informe.vigilados.map((d) => [
        d.nombre,
        d.objetivo ?? "—",
        d.texto ?? v(d.valor, d.unidad),
        resultado(d),
      ]),
    ),
  );
  if (r3) partes.push(...apartado14(informe));
  return `${partes.join("\n\n")}\n`;
}

/** Media de los % de sendas ganadas de unos grupos (null si ninguno tiene sendas). */
function mediaPct(gs: readonly GrupoInforme[]): number | null {
  const xs = gs.flatMap((g) => (g.pctGanadas === null ? [] : [g.pctGanadas]));
  return xs.length > 0 ? redondear(suma(xs) / xs.length) : null;
}

/**
 * Apartado 14 (R3): sendas ganadas por ascensión y compañía (con la diferencia frente a la ascensión 0), enseñanzas
 * aprendidas y hito de «Los Noctámbulos» (sendas ganadas sin ninguna batalla de día).
 */
function apartado14(informe: InformeSenda): string[] {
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
      const i = ascensiones.indexOf(a);
      const previa = i > 0 ? ascensiones[i - 1] : undefined;
      const antes =
        previa === undefined
          ? null
          : mediaPct(de(p, previa).filter((x) => iniciales.has(x.companyId)));
      const difAnterior = ini === null || antes === null ? null : redondear(ini - antes);
      return [
        p,
        String(a),
        ...companias.map((c) => v(gs.find((x) => x.companyId === c)?.pctGanadas ?? null, " %")),
        v(ini, " %"),
        v(mediaPct(gs), " %"),
        a === 0 ? "—" : v(dif),
        a === 0 ? "—" : v(difAnterior),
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
    "## 14. Ascensiones, compañías desbloqueables, enseñanzas e hito de «Los Noctámbulos» (R3)",
    "### Sendas ganadas por ascensión",
    "Media de las compañías iniciales, media de todas y diferencia (en puntos) de la media de las iniciales frente a la ascensión 0 y frente a la ascensión medida anterior (indicador 33, con «cauto»).",
    tabla(
      [
        "Política",
        "Ascensión",
        ...companias,
        "Media (iniciales)",
        "Media (todas)",
        "Frente a la ascensión 0",
        "Frente a la anterior",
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
    "### Enseñanzas de rival",
    "Veces que se ofreció (una por botín o visita al mercado) y se eligió cada pieza de `rivales.ensenables`, por política, en la ascensión 0 con las compañías iniciales; y sendas ganadas con alguna elegida y sin ninguna.",
    tabla(
      ["Política", "Pieza", "Ofrecida", "Elegida", "%"],
      Object.entries(informe.ensenanzasDeRival).flatMap(([p, m]) =>
        m.porPieza.map((x) => [p, x.id, String(x.ofrecidas), String(x.elegidas), v(x.pct, " %")]),
      ),
    ),
    tabla(
      ["Política", "Ganadas con alguna", "Ganadas sin ninguna", "Ventaja"],
      Object.entries(informe.ensenanzasDeRival).map(([p, m]) => [
        p,
        v(m.ganadasCon, " %"),
        v(m.ganadasSin, " %"),
        v(m.ventaja, " puntos"),
      ]),
    ),
    "### Hito de «Los Noctámbulos»",
    "Sendas ganadas sin ninguna batalla de día, sobre las sendas jugadas.",
    tabla(["Política", "Ascensión", "Ganadas sin día", "%", "Por compañía"], filasHito),
  ];
}
