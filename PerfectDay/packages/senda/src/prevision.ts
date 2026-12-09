/**
 * Ola 4, A-17 y A-18 (DEC-112 propuesta): previsión desde el núcleo de lo que el mapa debe anticipar antes de
 * marchar (días que se cierran por el camino y si serán perfectos; si se entra en vigilia) y del progreso del día
 * perfecto en curso. La interfaz solo lo pinta (DEC-079); usa las mismas funciones que la marcha de verdad
 * (`advanceClock`, `isPerfectDay`), sin azar: no adelanta malos encuentros.
 */
import { effectiveConfig, inVigil } from "./clock";
import { advanceClock, isPerfectDay } from "./core";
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
