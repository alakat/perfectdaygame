/**
 * TC-448 (HU-045, feliz): reloj de la senda por tramos, franjas, marchas y tramos de batalla. TC-449 (plazo y
 * refuerzos del plazo) se retiró por DEC-137. Los valores exactos salen de configuraciones fijadas en el propio test (withConfig);
 * con la configuración del fichero solo se comprueban invariantes.
 */
import { describe, expect, it } from "vitest";
import {
  arrivals,
  battleStretches,
  clockParts,
  legalActions,
  lightAt,
  nextSlotStart,
  slotAt,
  utPerStretch,
  type RunAction,
  type SendaCtx,
} from "../src";
import {
  act,
  fakeOutcome,
  ganarParada,
  newRun,
  resolve,
  toBattle,
  withConfig,
  lineal,
} from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());

/** Contexto con un reloj de prueba: `tramosPorFranja` tramos por franja (día de 4 × T). */
const conReloj = (base: SendaCtx, tramosPorFranja: number): SendaCtx =>
  withConfig(base, (c) => (c.reloj.tramosPorFranja = tramosPorFranja));

describe("TC-448 reloj de la senda: franjas, marchas, llegadas y batallas", () => {
  it("TC-448 límites de franja en tramos: el primer tramo de cada franja, el anterior y el cambio de día", () => {
    const filas: unknown[] = [];
    for (const T of [10, 3]) {
      const c = conReloj(ctx, T).config;
      const franjas = c.reloj.franjas;
      const D = 4 * T;
      expect(franjas.map((f) => f.id)).toEqual(["alba", "dia", "ocaso", "noche"]);
      franjas.forEach((f, i) => {
        const previa = franjas[(i + franjas.length - 1) % franjas.length];
        for (const k of [0, 1, 2]) {
          const reloj = k * D + i * T;
          expect(slotAt(c, reloj)).toBe(f.id);
          expect(lightAt(c, reloj)).toBe(f.luz);
          expect(clockParts(c, reloj)).toEqual({
            dia: k + 1,
            franja: f.id,
            tramo: 1,
            tramosFranja: T,
          });
          // El último tramo de la franja.
          expect(clockParts(c, reloj + T - 1)).toEqual({
            dia: k + 1,
            franja: f.id,
            tramo: T,
            tramosFranja: T,
          });
          if (reloj > 0) {
            expect(slotAt(c, reloj - 1)).toBe(previa?.id);
            expect(clockParts(c, reloj - 1).tramo).toBe(T);
          }
          filas.push({ T, reloj, franja: f.id, antes: reloj > 0 ? slotAt(c, reloj - 1) : null });
        }
      });
      // Cambio de día: el último tramo de la noche del día 1 y el primero del alba del día 2.
      expect(clockParts(c, D - 1)).toEqual({ dia: 1, franja: "noche", tramo: T, tramosFranja: T });
      expect(clockParts(c, D)).toEqual({ dia: 2, franja: "alba", tramo: 1, tramosFranja: T });
      expect(clockParts(c, 0)).toEqual({ dia: 1, franja: "alba", tramo: 1, tramosFranja: T });
      // nextSlotStart: primer reloj posterior en que empieza la franja.
      expect(nextSlotStart(c, 0, "alba")).toBe(D);
      expect(nextSlotStart(c, 0, "dia")).toBe(T);
      expect(nextSlotStart(c, 1, "ocaso")).toBe(2 * T);
      expect(nextSlotStart(c, 2 * T, "ocaso")).toBe(2 * T + D);
      expect(nextSlotStart(c, D - 1, "alba")).toBe(D);
      expect(nextSlotStart(c, D + 3 * T, "noche")).toBe(2 * D + 3 * T);
    }
    // Con la configuración del fichero: la franja se repite cada día y nextSlotStart siempre avanza.
    const cf = ctx.config;
    const Df = 4 * cf.reloj.tramosPorFranja;
    for (let r = 0; r < 3 * Df; r++) {
      expect(slotAt(cf, r + Df)).toBe(slotAt(cf, r));
      const sig = nextSlotStart(cf, r, "alba");
      expect(sig).toBeGreaterThan(r);
      expect(sig - r).toBeLessThanOrEqual(Df);
      expect(clockParts(cf, sig)).toMatchObject({ franja: "alba", tramo: 1 });
    }
    evidence("TC-448", "franjas.json", filas);
  });

  it("TC-448 arrivals() anuncia exactamente los tramos, el reloj, la franja y la luz de elegirParada", () => {
    let run = newRun(ctx, 17, "circulo");
    const log: unknown[] = [];
    for (let guard = 0; guard < 60 && run.fase !== "fin"; guard++) {
      if (run.fase === "mapa") {
        const [ll] = arrivals(ctx, run);
        const a = legalActions(ctx, run).find((x) => x.type === "elegirParada") as RunAction;
        expect(ll?.paradaId).toBe(a.type === "elegirParada" ? a.paradaId : "");
        const next = act(ctx, run, a);
        expect(next.reloj - run.reloj).toBe(ll?.tramos);
        expect(ctx.config.reloj.marchas).toContain(ll?.tramos);
        expect(next.reloj).toBe(ll?.reloj);
        expect(slotAt(ctx.config, next.reloj)).toBe(ll?.franja);
        expect(lightAt(ctx.config, next.reloj)).toBe(ll?.luz);
        if (next.pendiente?.fase === "despliegue") {
          expect(next.pendiente.luz).toBe(ll?.luz);
          expect(next.pendiente.reloj).toBe(next.reloj);
        }
        log.push({ ...ll, rival: ll?.rival?.plantillaId ?? null });
        run = next;
      } else if (run.fase === "despliegue") run = toBattle(ctx, run);
      else if (run.fase === "batalla")
        run = resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: 60 }));
      else
        run = act(
          ctx,
          run,
          legalActions(ctx, run).find((x) => x.type !== "abandonar") as RunAction,
        );
    }
    expect(run.resultado).toBe("victoria");
    expect(arrivals(ctx, run)).toEqual([]);
    evidence("TC-448", "llegadas.json", log);
  });

  it("TC-448 la batalla gasta battleStretches con utPorTramo 5 y 10; utPerStretch y tramosBatalla aplican las reliquias", () => {
    const filas: unknown[] = [];
    for (const upt of [5, 10]) {
      const c = withConfig(ctx, (x) => {
        x.reloj.utPorTramo = upt;
        x.reloj.utPorTramoMin = 3;
        x.reloj.tramosMinBatalla = 1;
      });
      const run = toBattle(c, newRun(c, 2, "guardia"));
      const after = ganarParada(c, run, { ut: 52 });
      const res = after.cronica.find((e) => e.tipo === "batallaResuelta");
      if (res?.tipo !== "batallaResuelta") throw new Error("sin batallaResuelta");
      // Una parada de k × utPorTramo UT gasta k tramos (las UT de todos sus asaltos, una sola conversión).
      expect(res.ut % 52).toBe(0);
      expect(after.reloj - run.reloj).toBe(Math.floor(res.ut / upt));
      expect(res.tramos).toBe(after.reloj - run.reloj);
      expect(battleStretches(c, run, 52)).toBe(upt === 5 ? 10 : 5);
      expect(battleStretches(c, run, 3 * upt)).toBe(3);
      expect(battleStretches(c, run, 0)).toBe(1);
      expect(battleStretches(c, run, upt - 1)).toBe(1);
      expect(utPerStretch(c, run)).toBe(upt);
      const ev = after.cronica.find((e) => e.tipo === "relojAvanzado" && e.causa === "batalla");
      expect(ev?.tipo === "relojAvanzado" && ev.tramos).toBe(after.reloj - run.reloj);
      // Mínimo de tramos por batalla fijado a 3.
      const min3 = withConfig(c, (x) => (x.reloj.tramosMinBatalla = 3));
      expect(battleStretches(min3, run, 2 * upt)).toBe(3);
      expect(battleStretches(min3, run, 4 * upt)).toBe(4);
      // Reliquias: utPorTramo −4 (con suelo utPorTramoMin) y tramosBatalla con gratis y extra.
      const conv = withConfig(c, (x) => {
        x.reliquias.lista = [
          {
            id: "r1",
            name: "R1",
            description: "",
            clase: "reliquia",
            familia: "reloj",
            efectos: [{ kind: "utPorTramo", delta: -4 }],
          },
          {
            id: "r2",
            name: "R2",
            description: "",
            clase: "reliquia",
            familia: "reloj",
            efectos: [{ kind: "tramosBatalla", gratis: 1, extra: 0 }],
          },
          {
            id: "r3",
            name: "R3",
            description: "",
            clase: "pacto",
            familia: "reloj",
            efectos: [{ kind: "tramosBatalla", gratis: 0, extra: 2 }],
          },
        ];
      });
      const solo1 = { ...run, reliquias: ["r1"] };
      const todas = { ...run, reliquias: ["r1", "r2", "r3"] };
      const u = Math.max(3, upt - 4);
      expect(utPerStretch(conv, solo1)).toBe(u);
      expect(battleStretches(conv, solo1, 52)).toBe(Math.floor(52 / u));
      expect(battleStretches(conv, todas, 52)).toBe(Math.floor(52 / u) - 1 + 2);
      // Las gratis nunca dejan la batalla por debajo de 0 tramos.
      expect(battleStretches(conv, { ...run, reliquias: ["r2", "r2"] }, 0)).toBe(0);
      filas.push({ utPorTramo: upt, ut: res.ut, tramos: after.reloj - run.reloj });
    }
    evidence("TC-448", "batalla-tramos.json", filas);
  });
});
