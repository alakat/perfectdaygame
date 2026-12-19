/**
 * La Senda sin plazo ni vigilia (DEC-137, ESP-015 §3): TC-1419 (reloj y rivales sin plazo), TC-1420 (puntuación sin
 * margen y senda perfecta sin reloj) y TC-1421 [alternativo] (guardado v2 rechazado).
 */
import { describe, expect, it } from "vitest";
import { advanceClock } from "../src/core";
import { generateRival } from "../src/rival";
import { parseRun, runScore, serializeRun } from "../src/score";
import type { RunEvent, RunState } from "../src/types";
import { newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

describe("TC-1419 reloj y rivales sin plazo ni vigilia", () => {
  it("TC-1419 avanzar el reloj 400 tramos no emite plazoVencido ni vigiliaIniciada", () => {
    const run = newRun(ctx, 3);
    const ev: RunEvent[] = [];
    const fin = advanceClock(ctx, run, 400, "marcha", ev);
    const tipos = [...new Set(ev.map((e) => e.tipo as string))].sort();
    expect(fin.reloj).toBe(run.reloj + 400);
    expect(tipos).toContain("relojAvanzado");
    expect(tipos).toContain("diaCerrado");
    // Solo el avance del reloj y los sucesos de cierre de día.
    for (const t of tipos)
      expect(["relojAvanzado", "diaCerrado", "provisionesCambiadas"]).toContain(t);
    evidence("TC-1419", "sucesos-400-tramos.json", { tipos, sucesos: ev.length });
  });

  it("TC-1419 ninguna llegada lleva refuerzos por retraso", () => {
    // Sin escalado por día, el único cambio entre el reloj 0 y uno tardío del mismo momento del día sería el plazo.
    const c = withConfig(ctx, (x) => (x.rivales.escaladoPorDia = 0));
    const run = newRun(c, 5);
    const parada = Object.values(run.paradas).find((p) => p.tipo === "batalla");
    if (!parada) throw new Error("sin batalla");
    const D = 4 * c.config.reloj.tramosPorFranja;
    const tarde = Math.ceil(1000 / D) * D;
    const pronto = generateRival(c, run, parada, 0);
    const luego = generateRival(c, run, parada, tarde);
    expect(luego.asaltos).toEqual(pronto.asaltos);
    expect(luego.avisos).toEqual(pronto.avisos);
    expect(luego).not.toHaveProperty("refuerzosPlazo");
    evidence("TC-1419", "rival-reloj-0-y-tardio.json", { tarde, pronto, luego });
  });
});

describe("TC-1420 puntuación sin margen", () => {
  it("TC-1420 la puntuación no tiene línea tramoDeMargen y la senda perfecta no mira el reloj", () => {
    const r = clone(newRun(ctx, 2));
    r.resultado = "victoria";
    r.fase = "fin";
    r.reloj = 5000;
    r.diasCerrados = 2;
    r.diasPerfectos = 2;
    const s = runScore(ctx, r as RunState);
    expect(s.lineas.map((l) => l.concepto)).not.toContain("tramoDeMargen");
    expect(s).not.toHaveProperty("tramosDeMargen");
    expect(s.sendaPerfecta).toBe(true);
    evidence("TC-1420", "puntuacion.json", s);
  });
});

describe("TC-1421 [alternativo] guardado anterior", () => {
  it("TC-1421 [alternativo] un guardado v2 con ultimaAcampada se rechaza con VERSION", () => {
    const run = newRun(ctx, 4);
    const nuevo = parseRun(ctx, serializeRun(run));
    expect(nuevo.ok).toBe(true);
    expect(run.version).toBe(3);
    expect(run).not.toHaveProperty("ultimaAcampada");
    const viejo = { ...clone(run), version: 2, ultimaAcampada: 0 };
    const r = parseRun(ctx, JSON.stringify(viejo));
    expect(r).toEqual({ ok: false, code: "VERSION" });
    evidence("TC-1421", "guardado-v2.json", { nuevo: nuevo.ok, viejo: r });
  });
});
