/**
 * Ola 4, A-17 y A-18 (DEC-112 propuesta): previsión desde el núcleo de lo que el mapa debe anticipar antes de
 * marchar (días que se cierran por el camino y si serán perfectos; si se entra en vigilia) y del progreso del día
 * perfecto en curso. La interfaz solo lo pinta (DEC-079); usa las mismas funciones que la marcha de verdad
 * (`advanceClock`, `isPerfectDay`), sin azar: no adelanta malos encuentros.
 */
import { effectiveConfig, inVigil, relicEffects, relicFactor } from "./clock";
import { advanceClock, isBadlyWounded, isPerfectDay } from "./core";
import type { Luz } from "@perfectday/content";
import type { RunEvent, RunState, SendaCtx } from "./types";

export interface CierreDia {
  readonly dia: number;
  readonly batallas: number;
  readonly bajas: number;
  readonly perfecto: boolean;
  /** Provisiones que da el cierre (las del día perfecto, o 0). */
  readonly provisiones: number;
}

export interface PrevisionMarcha {
  /** Días que se cierran durante la marcha, en orden. */
  readonly cierres: readonly CierreDia[];
  /** La marcha empieza la vigilia (no se estaba en ella y al llegar sí). */
  readonly entraEnVigilia: boolean;
  /** Al llegar se está en vigilia (ya se estaba o se entra). */
  readonly enVigilia: boolean;
}

/** Qué pasa con el reloj si se marcha `tramos` tramos desde ahora (los de `Llegada.tramos`). */
export function previewMarch(ctx: SendaCtx, run: RunState, tramos: number): PrevisionMarcha {
  const ev: RunEvent[] = [];
  const dp = effectiveConfig(ctx, run.ascension).reloj.diaPerfecto;
  const fin = advanceClock(ctx, run, tramos, "marcha", ev);
  const cierres = ev.flatMap((e): CierreDia[] =>
    e.tipo === "diaCerrado"
      ? [
          {
            dia: e.dia,
            batallas: e.batallas,
            bajas: e.bajas,
            perfecto: e.perfecto,
            provisiones: e.perfecto ? dp.provisiones : 0,
          },
        ]
      : [],
  );
  return {
    cierres,
    entraEnVigilia: ev.some((e) => e.tipo === "vigiliaIniciada"),
    enVigilia: inVigil(ctx, fin),
  };
}

export interface ProgresoDiaPerfecto {
  readonly dia: number;
  readonly batallas: number;
  readonly objetivo: number;
  readonly bajas: number;
  readonly maxBajas: number;
  /** Provisiones que da el día perfecto. */
  readonly provisiones: number;
  /** Ya cumple (si el día se cerrase ahora, sería perfecto). */
  readonly conseguido: boolean;
  /** Aún se puede conseguir (no se han pasado las bajas permitidas). */
  readonly posible: boolean;
}

/** Progreso del día perfecto en curso (ESP-009 §3.4). */
export function perfectDayProgress(ctx: SendaCtx, run: RunState): ProgresoDiaPerfecto {
  const dp = effectiveConfig(ctx, run.ascension).reloj.diaPerfecto;
  const d = run.diaEnCurso;
  return {
    dia: d.dia,
    batallas: d.batallas,
    objetivo: dp.batallas,
    bajas: d.bajas,
    maxBajas: dp.maxBajas,
    provisiones: dp.provisiones,
    conseguido: isPerfectDay(dp, d),
    posible: d.bajas <= dp.maxBajas,
  };
}

// ── Ola 6, A-05: recompensa de la batalla ───────────────────────────────────────────────────────

/** Desglose de la recompensa en provisiones de una batalla ganada con `ut` UT (las de toda la parada). */
export interface RecompensaBatalla {
  readonly base: number;
  readonly rapidez: number;
  readonly reliquias: number;
  readonly nocturno: number;
  readonly total: number;
}

/**
 * Recompensa en provisiones de una batalla ganada (ESP-009 §4.6, paso 7): tipo de parada + bono de rapidez +
 * reliquias y, de noche, el botín nocturno (ESP-010 §2.5, DEC-071). Única fórmula: la usan `resolveBattle` y
 * `previewBattleReward`.
 */
export function battleReward(
  ctx: SendaCtx,
  run: RunState,
  tipo: "batalla" | "elite" | "jefe",
  luz: Luz,
  ut: number,
): RecompensaBatalla {
  const config = effectiveConfig(ctx, run.ascension);
  const e = config.economia;
  const rapidez = Math.min(
    e.rapidezMax,
    Math.floor(Math.max(0, e.rapidezUtReferencia - ut) / e.rapidezPaso),
  );
  const extra = relicEffects(ctx, run).reduce(
    (s, x) => s + (x.kind === "provisionesPorBatalla" ? x.cantidad : 0),
    0,
  );
  const factor = relicFactor(ctx, run, "provisionesBatallaFactor");
  const ganancia = Math.round((e[tipo] + rapidez + extra) * factor);
  const total =
    luz === "noche" ? Math.ceil(ganancia * (1 + config.luz.botinNoche) - 1e-9) : ganancia;
  return {
    base: e[tipo],
    rapidez,
    reliquias: ganancia - e[tipo] - rapidez,
    nocturno: total - ganancia,
    total,
  };
}

/** A-05: lo que dará ganar la batalla de la parada en curso si acaba con `ut` UT, y cómo cambia el bono. */
export interface PrevisionRecompensa extends RecompensaBatalla {
  readonly tipoParada: "batalla" | "elite" | "jefe";
  /** UT totales de la parada con las que se calcula (las de esta partida más las de los asaltos anteriores). */
  readonly ut: number;
  readonly rapidezMax: number;
  /** Primera UT sin bono de rapidez (con ella o más, el bono es 0). */
  readonly rapidezSinBonoUt: number;
  /** Cada cuántas UT por debajo de la referencia se gana una provisión de bono. */
  readonly rapidezPaso: number;
  /** Última UT con la que se conserva el bono actual; null si ya no hay bono. */
  readonly rapidezHastaUt: number | null;
  /** La batalla es de noche: suma el botín nocturno. */
  readonly noche: boolean;
  /** Fracción del botín nocturno (0,25 = +25 %). */
  readonly botinNoche: number;
}

/**
 * A-05: previsión de la recompensa de la batalla de la parada en curso (fases «despliegue» y «batalla») si se gana
 * con `ut` UT de esta partida; se suman las de los asaltos anteriores. null fuera de una parada de combate.
 */
export function previewBattleReward(
  ctx: SendaCtx,
  run: RunState,
  ut: number,
): PrevisionRecompensa | null {
  const p = run.pendiente;
  if (p?.fase !== "despliegue" && p?.fase !== "batalla") return null;
  const config = effectiveConfig(ctx, run.ascension);
  const e = config.economia;
  const total = Math.round(ut) + p.utPrevias;
  const r = battleReward(ctx, run, p.tipo, p.luz, total);
  return {
    ...r,
    tipoParada: p.tipo,
    ut: total,
    rapidezMax: e.rapidezMax,
    rapidezSinBonoUt: e.rapidezUtReferencia - e.rapidezPaso + 1,
    rapidezPaso: e.rapidezPaso,
    rapidezHastaUt: r.rapidez > 0 ? e.rapidezUtReferencia - r.rapidez * e.rapidezPaso : null,
    noche: p.luz === "noche",
    botinNoche: config.luz.botinNoche,
  };
}

// ── Ola 6, A-16: riesgo al caer ─────────────────────────────────────────────────────────────────

/** Consecuencia de caer en esta batalla en el modo clásico: cicatriz (malherida) o muerte (malherida y llena). */
export type RiesgoCaida = "cicatriz" | "muerte";

/** Con `cicatrices` ya llevadas, otra caída malherida es la muerte (ESP-012 §4.4; regla del modo clásico). */
export function scarsFull(ctx: SendaCtx, run: RunState, cicatrices: number): boolean {
  return cicatrices >= effectiveConfig(ctx, run.ascension).caidas.maxCicatrices;
}

/**
 * A-16: en el modo clásico, las unidades de la compañía que empiezan la batalla de la parada en curso malheridas y qué
 * les pasa si caen: «cicatriz» o, con las cicatrices llenas, «muerte». Mismo criterio que `deployPending` (PV de
 * entrada con `initialPv`) y que `resolveBattle`. Con muerte permanente, o fuera del despliegue y de la batalla, vacío.
 */
export function fallRisks(ctx: SendaCtx, run: RunState): Readonly<Record<string, RiesgoCaida>> {
  const p = run.pendiente;
  if (run.muertePermanente || (p?.fase !== "despliegue" && p?.fase !== "batalla")) return {};
  const out: Record<string, RiesgoCaida> = {};
  for (const u of run.compania) {
    if (!isBadlyWounded(ctx, run, u, p.reloj, p.modificador)) continue;
    out[u.key] = scarsFull(ctx, run, u.cicatrices.length) ? "muerte" : "cicatriz";
  }
  return out;
}
