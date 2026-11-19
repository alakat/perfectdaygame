/** TC-448 (HU-045, feliz) y TC-449 (HU-045, error): reloj de la senda, franjas, marchas y plazo. */
import { describe, expect, it } from "vitest";
import {
  arrivals,
  battleMinutes,
  minutesPerUt,
  clockParts,
  deadline,
  deadlineSurcharge,
  legalActions,
  lightAt,
  slotAt,
  type RunAction,
  type RunState,
} from "../src";
import { act, fakeOutcome, newRun, resolve, toBattle, withConfig, lineal } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());
const at = (run: RunState, reloj: number): RunState => ({ ...clone(run), reloj });

describe("TC-448 reloj de la senda: franjas, marchas, llegadas y batallas", () => {
  it("TC-448 límites de franja: un minuto antes y el minuto exacto de cada cambio, y 23:59 → 00:00", () => {
    const franjas = ctx.config.reloj.franjas;
    const filas: unknown[] = [];
    franjas.forEach((f, i) => {
      const previa = franjas[(i - 1 + franjas.length) % franjas.length];
      for (const dia of [0, 1440, 2880]) {
        expect(slotAt(ctx.config, dia + f.desde)).toBe(f.id);
        expect(lightAt(ctx.config, dia + f.desde)).toBe(f.luz);
        expect(slotAt(ctx.config, dia + f.desde - 1)).toBe(previa?.id);
      }
      filas.push({ minuto: f.desde, franja: f.id, antes: slotAt(ctx.config, f.desde - 1) });
    });
    const ultima = franjas[franjas.length - 1];
    const primera = franjas[0];
    if (primera && primera.desde > 0) {
      expect(slotAt(ctx.config, 1439)).toBe(ultima?.id);
      expect(slotAt(ctx.config, 1440)).toBe(ultima?.id);
    }
    expect(clockParts(1439)).toEqual({ dia: 1, hora: 23, minuto: 59 });
    expect(clockParts(1440)).toEqual({ dia: 2, hora: 0, minuto: 0 });
    expect(clockParts(ctx.config.reloj.inicio)).toEqual({ dia: 1, hora: 6, minuto: 0 });
    evidence("TC-448", "franjas.json", filas);
  });

  it("TC-448 arrivals() anuncia exactamente el reloj, la franja y la luz de elegirParada", () => {
    let run = newRun(ctx, 17, "circulo");
    const log: unknown[] = [];
    for (let guard = 0; guard < 60 && run.fase !== "fin"; guard++) {
      if (run.fase === "mapa") {
        const [ll] = arrivals(ctx, run);
        const a = legalActions(ctx, run).find((x) => x.type === "elegirParada") as RunAction;
        expect(ll?.paradaId).toBe(a.type === "elegirParada" ? a.paradaId : "");
        const next = act(ctx, run, a);
        expect(next.reloj - run.reloj).toBe(ll?.minutos);
        expect(ctx.config.reloj.marchas).toContain(ll?.minutos);
        expect(next.reloj).toBe(ll?.reloj);
        expect(slotAt(ctx.config, next.reloj)).toBe(ll?.franja);
        if (next.pendiente?.fase === "despliegue") {
          expect(next.pendiente.luz).toBe(ll?.luz);
          expect(next.pendiente.reloj).toBe(next.reloj);
        }
        log.push(ll);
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
    expect(arrivals(ctx, run)).toEqual([]);
    evidence("TC-448", "llegadas.json", log);
  });

  it("TC-448 la batalla avanza battleMinutes con minutosPorUT 1 y 5; minutesPerUt aplica las reliquias", () => {
    const filas: unknown[] = [];
    for (const mpu of [1, 5]) {
      const c = withConfig(ctx, (x) => (x.reloj.minutosPorUT = mpu));
      const run = toBattle(c, newRun(c, 2, "guardia"));
      const after = resolve(c, run, fakeOutcome(c, run, { winner: "A", time: 52 }));
      expect(after.reloj - run.reloj).toBe(Math.max(1, Math.round(52 * mpu)));
      expect(battleMinutes(c, run, 52)).toBe(Math.max(1, Math.round(52 * mpu)));
      expect(battleMinutes(c, run, 0)).toBe(1);
      // minutesPerUt: reloj.minutosPorUT por el producto de los factores minutosPorUT de las reliquias.
      expect(minutesPerUt(c, run)).toBe(mpu);
      const conv = withConfig(c, (x) => {
        x.reliquias.lista = [
          {
            id: "r1",
            name: "R1",
            description: "",
            clase: "reliquia",
            familia: "reloj",
            efectos: [{ kind: "minutosPorUT", factor: 0.5 }],
          },
          {
            id: "r2",
            name: "R2",
            description: "",
            clase: "pacto",
            familia: "reloj",
            efectos: [{ kind: "minutosPorUT", factor: 3 }],
          },
        ];
      });
      const conReliquias = { ...run, reliquias: ["r1", "r2"] };
      expect(minutesPerUt(conv, conReliquias)).toBeCloseTo(mpu * 0.5 * 3);
      expect(battleMinutes(conv, conReliquias, 52)).toBe(Math.max(1, Math.round(52 * mpu * 1.5)));
      const ev = after.cronica.find((e) => e.tipo === "relojAvanzado" && e.causa === "batalla");
      expect(ev?.tipo === "relojAvanzado" && ev.minutos).toBe(after.reloj - run.reloj);
      filas.push({ minutosPorUT: mpu, ut: 52, minutos: after.reloj - run.reloj });
    }
    evidence("TC-448", "batalla-minutos.json", filas);
  });
});

describe("TC-449 [alternativo] plazo vencido y recargo del plazo", () => {
  it("TC-449 [alternativo] en el plazo exacto no hay recargo; un minuto después, una hora empezada; con tope", () => {
    const run = newRun(ctx);
    const plazo = deadline(ctx, run);
    const { recargoPorHora, recargoMax } = ctx.config.reloj;
    expect(plazo).toBe(ctx.config.reloj.plazo);
    expect(deadlineSurcharge(ctx, run, plazo)).toBe(0);
    expect(deadlineSurcharge(ctx, run, plazo - 1)).toBe(0);
    expect(deadlineSurcharge(ctx, run, plazo + 1)).toBeCloseTo(
      Math.min(recargoMax, recargoPorHora),
    );
    expect(deadlineSurcharge(ctx, run, plazo + 60)).toBeCloseTo(
      Math.min(recargoMax, recargoPorHora),
    );
    expect(deadlineSurcharge(ctx, run, plazo + 61)).toBeCloseTo(
      Math.min(recargoMax, 2 * recargoPorHora),
    );
    expect(deadlineSurcharge(ctx, run, plazo + 100 * 60)).toBeCloseTo(recargoMax);
    const filas = [0, 1, 60, 61, 121, 6000].map((m) => ({
      minutos: m,
      recargo: deadlineSurcharge(ctx, run, plazo + m),
    }));
    evidence("TC-449", "recargo.json", filas);
  });

  it("TC-449 [alternativo] pasado el plazo la senda sigue, el rival lleva el recargo y plazoVencido sale una vez", () => {
    let run = newRun(ctx, 4, "guardia");
    const plazo = deadline(ctx, run);
    const [ll] = arrivals(ctx, run);
    run = at(run, plazo - (ll?.minutos ?? 0) + 30); // la marcha cruza el plazo por 30 minutos
    const r1 = act(ctx, run, { type: "elegirParada", paradaId: ll?.paradaId ?? "" });
    expect(r1.fase).toBe("despliegue");
    expect(r1.cronica.filter((e) => e.tipo === "plazoVencido")).toHaveLength(1);
    const recargo = deadlineSurcharge(ctx, r1, r1.reloj);
    expect(recargo).toBeGreaterThan(0);
    const p = r1.pendiente;
    if (p?.fase !== "despliegue") throw new Error("sin despliegue");
    expect(p.rival.recargoPlazo).toBeCloseTo(recargo);
    const rv = ctx.config.rivales;
    expect(p.rival.presupuesto).toBe(Math.round(rv.presupuestoBase * (1 + recargo)));
    expect(arrivals(ctx, newRun(ctx, 4)).every((l) => l.recargoPlazo === 0)).toBe(true);
    // La batalla siguiente avanza el reloj y no vuelve a anunciar el plazo.
    const r2 = resolve(
      ctx,
      toBattle(ctx, r1),
      fakeOutcome(ctx, toBattle(ctx, r1), { winner: "A", time: 40 }),
    );
    expect(r2.fase).toBe("botin");
    expect(r2.cronica.filter((e) => e.tipo === "plazoVencido")).toHaveLength(1);
    evidence("TC-449", "plazo-vencido.json", { reloj: r1.reloj, plazo, rival: p.rival });
  });
});
