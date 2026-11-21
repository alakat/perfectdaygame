/**
 * TC-504 (HU-046, feliz): puntuación completa, senda perfecta, determinismo y 60 sendas completas al azar con el
 * senda.json real. Sustituye al TC-456 de R1 (200 sendas de un acto).
 */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { applyAction, legalActions, runScore, type RunState } from "../src";
import { newRun, randomRun } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

/** Victoria a medida con días cerrados y perfectos, sin muertes ni cicatrices, antes del plazo. */
function perfecta(): RunState {
  const r = clone(newRun(ctx, 5, "guardia"));
  r.resultado = "victoria";
  r.fase = "fin";
  r.reloj = Math.max(0, ctx.config.reloj.plazo - 1);
  r.diasCerrados = 3;
  r.diasPerfectos = 3;
  return r as RunState;
}

describe("TC-504 puntuación completa, senda perfecta y sendas completas", () => {
  it("TC-504 runScore suma los días perfectos y resta las maldiciones que quedan", () => {
    const pts = ctx.config.puntuacion;
    const maldicion = ctx.config.reliquias.lista.find((x) => x.clase === "maldicion");
    const r = clone(perfecta());
    r.reliquias = maldicion ? [maldicion.id] : [];
    const s = runScore(ctx, r as RunState);
    const linea = (c: string) => s.lineas.find((l) => l.concepto === c);
    expect(linea("diaPerfecto")).toEqual({
      concepto: "diaPerfecto",
      cantidad: 3,
      puntos: 3 * pts.diaPerfecto,
    });
    expect(linea("maldicion")?.cantidad).toBe(maldicion ? 1 : 0);
    expect(linea("maldicion")?.puntos).toBe((maldicion ? 1 : 0) * pts.maldicion);
    expect(s.multiplicador).toBe(ctx.config.modos.muertePermanente.multPuntuacion);
    expect(s.total).toBe(Math.round(s.lineas.reduce((t, l) => t + l.puntos, 0) * s.multiplicador));
    const clasico = clone(r);
    clasico.muertePermanente = false;
    const sc = runScore(ctx, clasico as RunState);
    expect(sc.multiplicador).toBe(1);
    expect(sc.total).toBe(sc.lineas.reduce((t, l) => t + l.puntos, 0));
    evidence("TC-504", "puntuacion.json", s);
  });

  it("TC-504 sendaPerfecta verdadera en una victoria perfecta y falsa con cada condición que falla", () => {
    expect(runScore(ctx, perfecta()).sendaPerfecta).toBe(true);
    const casos: Record<string, (r: ReturnType<typeof clone>) => void> = {
      derrota: (r) => (r.resultado = "derrota"),
      pasadoElPlazo: (r) => (r.reloj = ctx.config.reloj.plazo + 1),
      muerte: (r) => (r.muertas = [r.compania[0]]),
      cicatriz: (r) => (r.compania[0].cicatrices = [{ id: "x", attr: null }]),
      diaNoPerfecto: (r) => (r.diasPerfectos = r.diasCerrados - 1),
      sinDiasCerrados: (r) => ((r.diasCerrados = 0), (r.diasPerfectos = 0)),
    };
    const out: Record<string, boolean> = {};
    for (const [nombre, f] of Object.entries(casos)) {
      const r = clone(perfecta());
      f(r);
      out[nombre] = runScore(ctx, r as RunState).sendaPerfecta;
      expect(out[nombre]).toBe(false);
    }
    evidence("TC-504", "senda-perfecta.json", out);
  });

  it("TC-504 determinismo: misma semilla, compañía y acciones dan el mismo estado", () => {
    const a = randomRun(ctx, 11, "cazadores");
    const b = randomRun(ctx, 11, "cazadores");
    expect(stableHash(a)).toBe(stableHash(b));
  });

  it("TC-504 60 sendas (semillas 1 a 60, compañías alternadas) terminan sin excepción; toda acción legal se acepta", () => {
    const companias = ctx.config.companias.filter((c) => !c.desbloqueo).map((c) => c.id);
    const resumen: Record<string, number> = { victoria: 0, derrota: 0 };
    const fases: Record<string, number> = {};
    const tipos: Record<string, number> = {};
    for (let seed = 1; seed <= 60; seed++) {
      const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
      let reloj = -Infinity;
      const run = randomRun(ctx, seed, companyId, (r, legales) => {
        expect(r.reloj).toBeGreaterThanOrEqual(reloj);
        reloj = r.reloj;
        fases[r.fase] = (fases[r.fase] ?? 0) + 1;
        // Muestra de la regla 3: cada acción legal se acepta sin lanzar.
        if (seed <= 5) for (const a of legales) expect(applyAction(ctx, r, a).ok).toBe(true);
        expect(legalActions(ctx, r).length).toBeGreaterThan(0);
      });
      expect(run.fase).toBe("fin");
      expect(["victoria", "derrota"]).toContain(run.resultado);
      resumen[run.resultado] = (resumen[run.resultado] ?? 0) + 1;
      for (const e of run.cronica) tipos[e.tipo] = (tipos[e.tipo] ?? 0) + 1;
      const s = runScore(ctx, run);
      expect(Number.isFinite(s.total)).toBe(true);
    }
    expect((resumen.victoria ?? 0) + (resumen.derrota ?? 0)).toBe(60);
    evidence("TC-504", "sendas.json", { resumen, fases, eventos: tipos });
  }, 240_000);

  it("TC-504 60 sendas al azar ganando todas las batallas recorren los tres actos y toda acción legal se acepta", () => {
    const companias = ctx.config.companias.filter((c) => !c.desbloqueo).map((c) => c.id);
    const fases: Record<string, number> = {};
    const tipos: Record<string, number> = {};
    const puntos: number[] = [];
    for (let seed = 1; seed <= 60; seed++) {
      const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
      let reloj = -Infinity;
      const run = randomRun(
        ctx,
        seed,
        companyId,
        (r, legales) => {
          expect(r.reloj).toBeGreaterThanOrEqual(reloj);
          reloj = r.reloj;
          fases[r.fase] = (fases[r.fase] ?? 0) + 1;
          if (seed <= 10) for (const a of legales) expect(applyAction(ctx, r, a).ok).toBe(true);
        },
        true,
      );
      expect(run.resultado).toBe("victoria");
      const actos = new Set(run.visitadas.map((id) => run.paradas[id]?.acto));
      expect(actos.size).toBe(ctx.config.actos.length);
      expect(run.diasCerrados).toBeGreaterThanOrEqual(1);
      for (const e of run.cronica) tipos[e.tipo] = (tipos[e.tipo] ?? 0) + 1;
      puntos.push(runScore(ctx, run).total);
    }
    for (const f of ["campamento", "mercado", "encrucijada", "malEncuentro", "ascenso", "botin"])
      expect(fases[f] ?? 0).toBeGreaterThan(0);
    evidence("TC-504", "sendas-ganadas.json", { fases, eventos: tipos, puntos });
  }, 240_000);
});
