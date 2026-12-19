/**
 * Plantillas de encuentro (ESP-012 §4.4, regla 9; ESP-010 §4.4 y §4.6; DEC-068, DEC-072): TC-680 (sorteo por
 * tipo, acto y luz), TC-681 (presupuesto, mínimo, máximo y escalado por día), TC-682 (independencia de la compañía
 * y coincidencia con `arrivals`) y TC-683 [alternativo] (sin plantilla válida; núcleo más caro que el presupuesto).
 */
import { describe, expect, it } from "vitest";
import { parseSendaConfig, type Luz, type PlantillaDef } from "@perfectday/content";
import { clockParts } from "../src/clock";
import { bossFamily, generateRival, templateType } from "../src/rival";
import { act, newRun, withConfig } from "./helpers";
import { arrivals } from "../src/run";
import type { Parada, RunState, SendaCtx } from "../src/types";
import { clone, evidence, sendaCtx } from "./support";

const base = sendaCtx();
const SEMILLAS = 1000;
/** Un reloj de cada luz en el día 1: alba, día y noche. */
const relojDe = (c: SendaCtx, luz: Luz): number => {
  const T = c.config.reloj.tramosPorFranja;
  const i = c.config.reloj.franjas.findIndex((f) => f.luz === luz);
  return i * T + 1;
};
const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];
const combate = (run: RunState): Parada[] =>
  Object.values(run.paradas)
    .filter((p) => p.tipo === "batalla" || p.tipo === "elite" || p.tipo === "jefe")
    .sort((a, b) => a.id.localeCompare(b.id));
const plantilla = (c: SendaCtx, id: string): PlantillaDef | undefined =>
  c.config.rivales.plantillas.find((t) => t.id === id);

describe("TC-680 sorteo de la plantilla por tipo, acto y luz", () => {
  it("TC-680 en 1 000 semillas toda plantilla sale solo con su tipo, en sus actos y con sus luces; el jefe, de su familia", () => {
    const vistas: Record<string, number> = {};
    for (let seed = 1; seed <= SEMILLAS; seed++) {
      const run = newRun(base, seed);
      for (const parada of combate(run)) {
        for (const luz of LUCES) {
          const rival = generateRival(base, run, parada, relojDe(base, luz));
          const t = plantilla(base, rival.plantillaId);
          expect(t, rival.plantillaId).toBeDefined();
          if (!t) continue;
          expect(t.tipo).toBe(templateType(base.config, parada));
          expect(t.actos).toContain(parada.acto);
          expect(t.luces).toContain(luz);
          expect(t.peso).toBeGreaterThan(0);
          if (t.tipo === "jefe") expect(t.familia).toBe(bossFamily(base, run, parada.acto));
          expect(rival.name).toBe(t.name);
          expect(rival.profileId).toBe(t.profileId);
          vistas[t.id] = (vistas[t.id] ?? 0) + 1;
        }
      }
    }
    // Con 1 000 semillas salen todas las plantillas de los datos.
    for (const t of base.config.rivales.plantillas) expect(vistas[t.id], t.id).toBeGreaterThan(0);
    evidence("TC-680", "plantillas-vistas.json", vistas);
  }, 120_000);
});

describe("TC-681 presupuesto, mínimo, máximo y escalado por día", () => {
  it("TC-681 en 1 000 semillas cada asalto tiene entre unidadesMin (el primero) y unidadesMax unidades", () => {
    const rv = base.config.rivales;
    const porActo: Record<number, { min: number; max: number }> = {};
    for (let seed = 1; seed <= SEMILLAS; seed++) {
      const run = newRun(base, seed);
      for (const parada of combate(run)) {
        const rival = generateRival(base, run, parada, relojDe(base, "dia"));
        const min = rv.unidadesMin[parada.acto - 1] ?? 0;
        const max = rv.unidadesMax[parada.acto - 1] ?? Infinity;
        rival.asaltos.forEach((a, i) => {
          const n = a.units.length;
          if (i === 0) expect(n).toBeGreaterThanOrEqual(min);
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(max);
          const s = (porActo[parada.acto] ??= { min: Infinity, max: 0 });
          s.min = Math.min(s.min, n);
          s.max = Math.max(s.max, n);
        });
      }
    }
    evidence("TC-681", "unidades-por-acto.json", porActo);
  }, 120_000);

  it("TC-681 el presupuesto es (base + por parada) × mult × (1 + escaladoPorDia × albas pasadas) y se reparte por fracción", () => {
    const ctx = withConfig(base, (c) => {
      c.rivales.presupuestoBase = 30;
      c.rivales.presupuestoPorParada = 3;
      delete c.rivales.escalado; // ola 7: este caso mide la curva por parada de DEC-072
      c.rivales.escaladoPorDia = 0.1;
    });
    const D = 4 * ctx.config.reloj.tramosPorFranja;
    const filas: Record<string, unknown>[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const run = newRun(ctx, seed);
      for (const parada of combate(run).filter((p) => p.acto === 1)) {
        for (const dia of [1, 2, 3]) {
          const reloj = (dia - 1) * D + 1;
          expect(clockParts(ctx.config, reloj).dia).toBe(dia);
          const rival = generateRival(ctx, run, parada, reloj);
          const t = plantilla(ctx, rival.plantillaId);
          const esperado = Math.round(
            (30 + 3 * (parada.etapa - 1)) * (t?.mult ?? 0) * (1 + 0.1 * (dia - 1)),
          );
          expect(rival.presupuesto).toBe(esperado);
          if (seed === 1)
            filas.push({
              parada: parada.id,
              dia,
              plantilla: t?.id,
              presupuesto: rival.presupuesto,
            });
        }
      }
    }
    // Sin escalado, el mismo rival el día 1 y el día 3 tiene el mismo presupuesto.
    const sin = withConfig(ctx, (c) => (c.rivales.escaladoPorDia = 0));
    const run = newRun(sin, 1);
    const parada = combate(run)[0] as Parada;
    expect(generateRival(sin, run, parada, 1).presupuesto).toBe(
      generateRival(sin, run, parada, 2 * D + 1).presupuesto,
    );
    evidence("TC-681", "presupuesto.json", filas);
  });
});

describe("TC-682 independencia de la compañía y coincidencia con arrivals", () => {
  it("TC-682 el rival de una parada no cambia al cambiar la compañía, las plazas o las provisiones", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const run = newRun(base, seed);
      const otra = clone(newRun(base, seed, "circulo"));
      otra.compania = otra.compania.slice(0, 1);
      otra.plazas = base.config.compania.plazasMax;
      otra.provisiones = 999;
      for (const parada of combate(run)) {
        for (const luz of LUCES) {
          const a = generateRival(base, run, parada, relojDe(base, luz));
          const b = generateRival(base, otra as RunState, parada, relojDe(base, luz));
          expect({ ...b, avisos: [] }).toEqual({ ...a, avisos: [] });
        }
      }
    }
  }, 60_000); // 200 semillas × paradas × luces: pasa de 5 s con la suite entera en paralelo

  it("TC-682 en 1 000 semillas el rival de arrivals es el mismo que se fija al entrar en la parada", () => {
    let comprobadas = 0;
    const ejemplo: unknown[] = [];
    for (let seed = 1; seed <= SEMILLAS; seed++) {
      const run = newRun(base, seed);
      for (const l of arrivals(base, run)) {
        const parada = run.paradas[l.paradaId];
        if (!l.rival) {
          expect(["encrucijada", "campamento", "mercado"]).toContain(parada?.tipo);
          continue;
        }
        const r = act(base, run, { type: "elegirParada", paradaId: l.paradaId });
        if (r.pendiente?.fase !== "despliegue") continue; // un mal encuentro en la marcha
        expect(r.pendiente.rival).toEqual(l.rival);
        comprobadas++;
        if (ejemplo.length < 3) ejemplo.push(l.rival);
      }
    }
    expect(comprobadas).toBeGreaterThan(SEMILLAS);
    evidence("TC-682", "llegadas.json", { comprobadas, ejemplo });
  }, 120_000);
});

describe("TC-683 [alternativo] plantillas en los bordes", () => {
  it("TC-683 [alternativo] sin 4 plantillas de batalla válidas para un acto y una luz, parseSendaConfig lo impide", () => {
    const c = clone(base.config);
    for (const t of c.rivales.plantillas)
      if (t.tipo === "batalla") t.luces = t.luces.filter((l: Luz) => l !== "noche");
    const r = parseSendaConfig(c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.some((e) => e.includes("luz noche"))).toBe(true);
    evidence("TC-683", "sin-plantilla.json", r);
  });

  it("TC-683 [alternativo] un núcleo más caro que el presupuesto entra entero, sin relleno, y el mínimo se completa con la unidad de relleno", () => {
    const ctx = withConfig(base, (c) => {
      c.rivales.presupuestoBase = 1;
      c.rivales.presupuestoPorParada = 0;
      delete c.rivales.escalado; // ola 7: sin la curva por acto (DEC-125), el presupuesto es 1
    });
    let vistos = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const run = newRun(ctx, seed);
      for (const parada of combate(run)) {
        const rival = generateRival(ctx, run, parada, relojDe(ctx, "dia"));
        const t = plantilla(ctx, rival.plantillaId);
        const jugados = (t?.asaltos ?? []).filter((x) => x.extra !== true);
        rival.asaltos.forEach((a, i) => {
          const nucleo = jugados[i]?.nucleo ?? [];
          expect(a.units.slice(0, nucleo.length).map((u) => u.unitId)).toEqual(
            nucleo.map((u) => u.unitId),
          );
          const resto = a.units.slice(nucleo.length);
          for (const u of resto) {
            expect(u).toMatchObject({ unitId: ctx.config.rivales.unidadDeRelleno, rank: 1 });
          }
          const min = i === 0 ? (ctx.config.rivales.unidadesMin[parada.acto - 1] ?? 1) : 1;
          expect(a.units.length).toBe(Math.max(nucleo.length, min));
          if (nucleo.length > 0) vistos++;
        });
      }
    }
    expect(vistos).toBeGreaterThan(0);
    evidence("TC-683", "nucleo-caro.json", { asaltosConNucleo: vistos });
  });
});
