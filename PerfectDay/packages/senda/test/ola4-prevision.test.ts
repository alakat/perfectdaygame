/**
 * Ola 4, A-17 y A-18 (DEC-112 propuesta): previsión de la marcha (días que se cierran y vigilia) y progreso del día
 * perfecto, desde el núcleo. TC-1120.
 */
import { describe, expect, it } from "vitest";
import {
  applyAction,
  arrivals,
  createRun,
  effectiveConfig,
  perfectDayProgress,
  previewMarch,
  type RunState,
} from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

function nueva(seed = 20261119): RunState {
  const r = createRun(ctx, { seed, companyId: "guardia", muertePermanente: true });
  if (!r.ok) throw new Error(r.code);
  return r.run;
}

const dia = () => {
  const c = effectiveConfig(ctx, 0).reloj;
  return c.franjas.length * c.tramosPorFranja;
};

describe("TC-1120 previsión de la marcha y del día perfecto", () => {
  it("TC-1120 la previsión coincide con lo que pasa al marchar (cierres de día y vigilia)", () => {
    const out: unknown[] = [];
    let comprobadas = 0;
    // Relojes al final del día y con la última acampada lejos, para que la marcha cierre días y empiece la vigilia.
    for (const desfase of [1, 2, 3, 5]) {
      const base = nueva();
      const run: RunState = {
        ...base,
        reloj: dia() - desfase,
        ultimaAcampada: dia() - desfase - effectiveConfig(ctx, 0).reloj.vigilia.tramos + 1,
        diaEnCurso: { dia: 1, batallas: 2, bajas: 0 },
      };
      for (const l of arrivals(ctx, run)) {
        const p = previewMarch(ctx, run, l.tramos);
        const r = applyAction(ctx, run, { type: "elegirParada", paradaId: l.paradaId });
        if (!r.ok) throw new Error(r.code);
        // Un mal encuentro (azar) puede añadir tiempo: solo se comparan las marchas sin él.
        if (r.eventos.some((e) => e.tipo === "malEncuentro")) continue;
        const reales = r.eventos.flatMap((e) =>
          e.tipo === "diaCerrado" ? [{ dia: e.dia, perfecto: e.perfecto }] : [],
        );
        expect(p.cierres.map((c) => ({ dia: c.dia, perfecto: c.perfecto }))).toEqual(reales);
        expect(p.entraEnVigilia).toBe(r.eventos.some((e) => e.tipo === "vigiliaIniciada"));
        comprobadas += 1;
        out.push({ desfase, parada: l.paradaId, tramos: l.tramos, prevision: p });
      }
    }
    expect(comprobadas).toBeGreaterThan(0);
    expect(
      out.some((x) => (x as { prevision: { cierres: unknown[] } }).prevision.cierres.length > 0),
    ).toBe(true);
    evidence("TC-1120", "prevision-marchas.json", out);
  });

  it("TC-1120 un cierre perfecto da las provisiones del día perfecto; uno que no, ninguna", () => {
    const dp = effectiveConfig(ctx, 0).reloj.diaPerfecto;
    const base = nueva();
    const al = (batallas: number, bajas: number) =>
      previewMarch(
        ctx,
        {
          ...base,
          reloj: dia() - 1,
          ultimaAcampada: dia() - 1,
          diaEnCurso: { dia: 1, batallas, bajas },
        },
        1,
      ).cierres[0];
    expect(al(dp.batallas, 0)).toMatchObject({
      dia: 1,
      perfecto: true,
      provisiones: dp.provisiones,
    });
    expect(al(dp.batallas - 1, 0)).toMatchObject({ perfecto: false, provisiones: 0 });
    expect(al(dp.batallas, dp.maxBajas + 1)).toMatchObject({ perfecto: false, provisiones: 0 });
  });

  it("TC-1120 [alternativo] una marcha de 0 tramos o dentro del mismo día no cierra nada", () => {
    const run = nueva();
    expect(previewMarch(ctx, run, 0)).toEqual({
      cierres: [],
      entraEnVigilia: false,
      enVigilia: false,
    });
    expect(previewMarch(ctx, run, 1).cierres).toEqual([]);
  });

  it("TC-1120 progreso del día perfecto: objetivo de la configuración, conseguido y posible", () => {
    const dp = effectiveConfig(ctx, 0).reloj.diaPerfecto;
    const base = nueva();
    const p0 = perfectDayProgress(ctx, base);
    expect(p0).toMatchObject({
      dia: 1,
      batallas: 0,
      objetivo: dp.batallas,
      maxBajas: dp.maxBajas,
      provisiones: dp.provisiones,
      conseguido: false,
      posible: true,
    });
    const hecho = perfectDayProgress(ctx, {
      ...base,
      diaEnCurso: { dia: 2, batallas: dp.batallas, bajas: 0 },
    });
    expect(hecho).toMatchObject({ dia: 2, conseguido: true, posible: true });
    const roto = perfectDayProgress(ctx, {
      ...base,
      diaEnCurso: { dia: 2, batallas: dp.batallas, bajas: dp.maxBajas + 1 },
    });
    expect(roto).toMatchObject({ conseguido: false, posible: false });
  });
});
