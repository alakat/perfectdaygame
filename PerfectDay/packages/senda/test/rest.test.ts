/**
 * TC-450 (HU-045 y HU-048, feliz) y TC-451 (HU-045 y HU-048, error): descansos de pago al raso, en tramos. El reloj
 * de prueba se fija en el test (10 tramos por franja: alba 0–9, día 10–19, ocaso 20–29, noche 30–39; alto de 3 tramos,
 * acampada mínima de 10); precios y curas se leen de la configuración. Sin vigilia (DEC-137).
 */
import { describe, expect, it } from "vitest";
import {
  applyAction,
  clockParts,
  legalActions,
  restOptions,
  unitMaxPv,
  type RunAction,
  type RunState,
  type TipoDescanso,
} from "../src";
import { act, newRun, resolverAscensos, toBattle, winFake, withConfig, lineal } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

// Reloj de prueba fijado aquí.
const ctx = withConfig(lineal(sendaCtx()), (c) => {
  c.reloj.tramosPorFranja = 10;
  c.descansos.alto.tramos = 3;
  c.descansos.acampar.minimoTramos = 10;
});
const d = ctx.config.descansos;

/** Senda en el mapa con reloj, PV y provisiones a medida. */
function state(o: { reloj?: number; pv?: number; provisiones?: number } = {}): RunState {
  const r = clone(newRun(ctx, 3, "guardia"));
  if (o.reloj !== undefined) r.reloj = o.reloj;
  if (o.pv !== undefined) for (const u of r.compania) u.pv = o.pv;
  if (o.provisiones !== undefined) r.provisiones = o.provisiones;
  return r as RunState;
}
const opt = (run: RunState, t: TipoDescanso) => restOptions(ctx, run).find((o) => o.descanso === t);
const coste = (run: RunState, porUnidad: number) =>
  Math.ceil(porUnidad * run.compania.length * d.multPrecio - 1e-9);

describe("TC-450 descansos de pago al raso", () => {
  const log: Record<string, unknown> = {};

  it("TC-450 un alto suma sus tramos, cura su fracción y cobra por unidad; restOptions lo anuncia", () => {
    const run = state({ reloj: 15, pv: 1, provisiones: 50 });
    const o = opt(run, "alto");
    const after = act(ctx, run, { type: "descansar", descanso: "alto" });
    expect(after.reloj).toBe(18);
    expect(o?.hasta).toBe(18);
    expect(run.provisiones - after.provisiones).toBe(coste(run, d.alto.costePorUnidad));
    expect(o?.coste.provisiones).toBe(coste(run, d.alto.costePorUnidad));
    expect(o?.coste.tramos).toBe(3);
    expect(o?.cura).toBeCloseTo(d.alto.cura);
    expect(o?.riesgo).toBe(0);
    for (const u of after.compania) {
      expect(u.pv).toBe(
        Math.min(
          unitMaxPv(ctx, after, u.key),
          1 + Math.round(d.alto.cura * unitMaxPv(ctx, after, u.key)),
        ),
      );
    }
    expect(after.descansoUsado).toBe(true);
    const ev = after.cronica.find((e) => e.tipo === "relojAvanzado" && e.causa === "descanso");
    expect(ev?.tipo === "relojAvanzado" && ev.tramos).toBe(3);
    log.alto = { opcion: o, eventos: after.cronica.slice(-6) };
  });

  it("TC-450 acampar hasta el alba y hasta el ocaso llevan al primer tramo de la franja de destino posterior", () => {
    for (const [t, desde, hasta, franja] of [
      ["acamparAlba", 30, 40, "alba"],
      ["acamparAlba", 12, 40, "alba"],
      ["acamparOcaso", 5, 20, "ocaso"],
      ["acamparOcaso", 20, 60, "ocaso"],
    ] as const) {
      const run = state({ reloj: desde, pv: 1, provisiones: 50 });
      const o = opt(run, t);
      const after = act(ctx, run, { type: "descansar", descanso: t });
      expect(after.reloj).toBe(hasta);
      expect(clockParts(ctx.config, after.reloj)).toMatchObject({ franja, tramo: 1 });
      expect(o?.hasta).toBe(hasta);
      expect(o?.coste.tramos).toBe(hasta - desde);
      expect(o?.comoAlto).toBe(false);
      expect(run.provisiones - after.provisiones).toBe(coste(run, d.acampar.costePorUnidad));
      for (const u of after.compania) {
        expect(u.pv).toBe(
          Math.min(
            unitMaxPv(ctx, after, u.key),
            1 + Math.round(d.acampar.cura * unitMaxPv(ctx, after, u.key)),
          ),
        );
      }
      log[`${t}-${desde}`] = { opcion: o, reloj: after.reloj };
    }
    evidence("TC-450", "descansos.json", log);
  });
});

describe("TC-451 [alternativo] bordes de los descansos", () => {
  const log: Record<string, unknown> = {};

  it("TC-451 [alternativo] segundo descanso en el tramo: DESCANSO_USADO; vuelve tras llegar a la parada siguiente", () => {
    const run = act(ctx, state({ provisiones: 50 }), { type: "descansar", descanso: "alto" });
    const r = applyAction(ctx, run, { type: "descansar", descanso: "alto" });
    expect(r.ok ? "ok" : r.code).toBe("DESCANSO_USADO");
    expect(legalActions(ctx, run).some((a) => a.type === "descansar")).toBe(false);
    expect(restOptions(ctx, run).every((o) => !o.disponible && o.motivo === "DESCANSO_USADO")).toBe(
      true,
    );
    // Gana la batalla, resuelve los ascensos que haya dado la experiencia y elige un botín sin unidad.
    let next = resolverAscensos(ctx, winFake(ctx, toBattle(ctx, run)));
    expect(next.fase).toBe("botin");
    const botin = legalActions(ctx, next).find(
      (a) => a.type === "elegirBotin" && a.unidad === undefined,
    ) as RunAction;
    next = resolverAscensos(ctx, act(ctx, next, botin));
    expect(next.fase).toBe("mapa");
    expect(next.descansoUsado).toBe(false);
    expect(legalActions(ctx, next).filter((a) => a.type === "descansar")).toHaveLength(3);
    log.usado = r.ok ? null : r.code;
  });

  it("TC-451 [alternativo] sin provisiones no cobra ni cura, pero el reloj avanza", () => {
    const run = state({ reloj: 30, pv: 1, provisiones: 0 });
    const o = opt(run, "acamparAlba");
    expect(o?.pagado).toBe(false);
    expect(o?.cura).toBe(0);
    expect(o?.hasta).toBe(40);
    const after = act(ctx, run, { type: "descansar", descanso: "acamparAlba" });
    expect(after.provisiones).toBe(0);
    expect(after.reloj).toBe(40);
    for (const u of after.compania) expect(u.pv).toBe(1);
    const ev = after.cronica.find((e) => e.tipo === "descansoHecho");
    expect(ev?.tipo === "descansoHecho" && ev.pagado).toBe(false);
    log.sinProvisiones = ev;
  });

  it("TC-451 [alternativo] una acampada de menos de minimoTramos vale como un alto", () => {
    // Del tramo 35 (noche) al alba del día 2 (tramo 40): 5 tramos, menos que los 10 de la acampada mínima.
    const run = state({ reloj: 35, pv: 1, provisiones: 50 });
    const o = opt(run, "acamparAlba");
    expect(o?.comoAlto).toBe(true);
    expect(o?.coste.provisiones).toBe(coste(run, d.alto.costePorUnidad));
    expect(o?.coste.tramos).toBe(5);
    const after = act(ctx, run, { type: "descansar", descanso: "acamparAlba" });
    expect(after.reloj).toBe(40);
    expect(clockParts(ctx.config, after.reloj)).toMatchObject({ dia: 2, franja: "alba", tramo: 1 });
    // Justo en el límite (10 tramos hasta el alba) ya es una acampada.
    expect(opt(state({ reloj: 30, provisiones: 50 }), "acamparAlba")?.comoAlto).toBe(false);
    log.corta = o;
    evidence("TC-451", "bordes.json", log);
  });
});
