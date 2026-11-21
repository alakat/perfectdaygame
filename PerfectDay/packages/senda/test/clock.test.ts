/**
 * TC-448 (HU-045, feliz) y TC-449 (HU-045, error): reloj de la senda por tramos, franjas, marchas, tramos de batalla,
 * plazo y refuerzos del plazo. Los valores exactos salen de configuraciones fijadas en el propio test (withConfig);
 * con la configuración del fichero solo se comprueban invariantes.
 */
import { describe, expect, it } from "vitest";
import {
  arrivals,
  battleStretches,
  clockParts,
  deadline,
  deadlineReinforcements,
  legalActions,
  lightAt,
  nextSlotStart,
  slotAt,
  utPerStretch,
  type RunAction,
  type RunState,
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
import { clone, evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());
const at = (run: RunState, reloj: number): RunState => ({ ...clone(run), reloj });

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

describe("TC-449 [alternativo] plazo vencido y refuerzos del plazo", () => {
  /** Plazo y recargo de prueba: plazo 100; 1 unidad por cada 6 tramos empezados, hasta 3; marchas de 10 tramos. */
  const cp = withConfig(ctx, (c) => {
    c.reloj.marchas = [10];
    c.reloj.marchaMin = 1;
    c.reloj.plazo = 100;
    c.reloj.recargo.tramosPorUnidad = 6;
    c.reloj.recargo.maxUnidades = 3;
  });

  it("TC-449 [alternativo] en el plazo exacto no hay refuerzos; un tramo después, uno; uno por cada 6 empezados, con tope", () => {
    const run = newRun(cp);
    expect(deadline(cp, run)).toBe(100);
    const filas = [-1, 0, 1, 6, 7, 12, 13, 18, 19, 1000].map((d) => ({
      retraso: d,
      refuerzos: deadlineReinforcements(cp, run, 100 + d),
    }));
    expect(filas.map((f) => f.refuerzos)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 3, 3]);
    // Con la configuración del fichero: 0 hasta el plazo; después crece de uno en uno hasta maxUnidades.
    const r0 = newRun(ctx);
    const plazo = deadline(ctx, r0);
    const { tramosPorUnidad, maxUnidades } = ctx.config.reloj.recargo;
    expect(plazo).toBe(ctx.config.reloj.plazo);
    expect(deadlineReinforcements(ctx, r0, plazo)).toBe(0);
    expect(deadlineReinforcements(ctx, r0, plazo + 1)).toBe(Math.min(maxUnidades, 1));
    let prev = 0;
    for (let d = 1; d <= (maxUnidades + 2) * tramosPorUnidad; d++) {
      const v = deadlineReinforcements(ctx, r0, plazo + d);
      expect(v - prev === 0 || v - prev === 1).toBe(true);
      expect(v).toBe(Math.min(maxUnidades, Math.ceil(d / tramosPorUnidad)));
      prev = v;
    }
    expect(prev).toBe(maxUnidades);
    evidence("TC-449", "refuerzos.json", filas);
  });

  it("TC-449 [alternativo] pasado el plazo la senda sigue, el rival lleva los refuerzos y plazoVencido sale una vez", () => {
    let run = newRun(cp, 4, "guardia");
    expect(arrivals(cp, run)[0]?.tramos).toBe(10);
    run = at(run, 98); // la marcha de 10 tramos sale antes del plazo y lo cruza por 8: 2 refuerzos
    const [ll] = arrivals(cp, run);
    expect(ll?.reloj).toBe(108);
    expect(ll?.refuerzosPlazo).toBe(2);
    const r1 = act(cp, run, { type: "elegirParada", paradaId: ll?.paradaId ?? "" });
    expect(r1.fase).toBe("despliegue");
    expect(r1.reloj).toBe(108);
    expect(r1.cronica.filter((e) => e.tipo === "plazoVencido")).toHaveLength(1);
    expect(deadlineReinforcements(cp, r1, r1.reloj)).toBe(2);
    const p = r1.pendiente;
    if (p?.fase !== "despliegue") throw new Error("sin despliegue");
    expect(p.rival.refuerzosPlazo).toBe(2);
    expect(p.rival.avisos).toContain("refuerzos");
    const unidad = cp.config.reloj.recargo.unidad;
    const enPrimero = p.rival.asaltos[0]?.units.filter((u) => u.unitId === unidad) ?? [];
    expect(enPrimero.length).toBeGreaterThanOrEqual(2);
    expect(enPrimero.slice(-2).every((u) => u.rank === 1)).toBe(true);
    expect(arrivals(cp, newRun(cp, 4)).every((l) => l.refuerzosPlazo === 0)).toBe(true);
    // La batalla siguiente avanza el reloj y no vuelve a anunciar el plazo.
    const r2 = ganarParada(cp, r1);
    expect(r2.reloj).toBeGreaterThan(r1.reloj);
    expect(r2.fase === "botin" || r2.fase === "mapa").toBe(true);
    expect(r2.cronica.filter((e) => e.tipo === "plazoVencido")).toHaveLength(1);
    evidence("TC-449", "plazo-vencido.json", { reloj: r1.reloj, plazo: 100, rival: p.rival });
  });
});
