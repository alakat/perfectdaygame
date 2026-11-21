/**
 * TC-450 (HU-045 y HU-048, feliz) y TC-451 (HU-045 y HU-048, error): descansos de pago al raso y vigilia, en tramos.
 * El reloj de prueba se fija en el test (10 tramos por franja: alba 0–9, día 10–19, ocaso 20–29, noche 30–39; alto de
 * 3 tramos, acampada mínima de 10, vigilia de 40); precios y curas se leen de la configuración.
 */
import type { Attr } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  awakeStretches,
  battleSetup,
  clockParts,
  inVigil,
  legalActions,
  restOptions,
  unitAttrs,
  unitMaxPv,
  type RunAction,
  type RunState,
  type TipoDescanso,
} from "../src";
import { act, newRun, resolverAscensos, toBattle, winFake, withConfig, lineal } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

// Agotamiento de prueba sobre la iniciativa, sin depender del valor real; reloj de prueba fijado aquí.
const ctx = withConfig(lineal(sendaCtx()), (c) => {
  const a = c.aflicciones.lista.find((x: { id: string }) => x.id === c.reloj.vigilia.afliccion);
  a.efecto = { kind: "atributo", attr: "INI", delta: -1 };
  c.reloj.tramosPorFranja = 10;
  c.reloj.vigilia.tramos = 40;
  c.descansos.alto.tramos = 3;
  c.descansos.acampar.minimoTramos = 10;
});
const d = ctx.config.descansos;
const VIGILIA = 40;
const agot = { attr: "INI" as Attr, delta: -1 };

/** Senda en el mapa con reloj, PV y provisiones a medida. */
function state(
  o: { reloj?: number; pv?: number; provisiones?: number; ultimaAcampada?: number } = {},
): RunState {
  const r = clone(newRun(ctx, 3, "guardia"));
  if (o.reloj !== undefined) r.reloj = o.reloj;
  r.ultimaAcampada = o.ultimaAcampada ?? r.reloj;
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
    expect(after.ultimaAcampada).toBe(run.ultimaAcampada);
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
      expect(after.ultimaAcampada).toBe(after.reloj);
      log[`${t}-${desde}`] = { opcion: o, reloj: after.reloj };
    }
  });

  it("TC-450 acampar termina la vigilia y unitAttrs deja de aplicar el Agotamiento", () => {
    const run = state({ reloj: 70, ultimaAcampada: 70 - VIGILIA - 1, provisiones: 50 });
    expect(inVigil(ctx, run)).toBe(true);
    expect(awakeStretches(run)).toBe(VIGILIA + 1);
    const base = run.compania[0];
    expect(unitAttrs(ctx, run, "u1")[agot.attr]).toBe(
      Math.max(1, (base?.attrs[agot.attr] ?? 0) + agot.delta),
    );
    expect(opt(run, "acamparAlba")?.terminaVigilia).toBe(true);
    const after = act(ctx, run, { type: "descansar", descanso: "acamparAlba" });
    expect(after.reloj).toBe(80);
    expect(inVigil(ctx, after)).toBe(false);
    expect(awakeStretches(after)).toBe(0);
    expect(unitAttrs(ctx, after, "u1")[agot.attr]).toBe(base?.attrs[agot.attr]);
    expect(after.cronica.some((e) => e.tipo === "vigiliaTerminada")).toBe(true);
    log.vigilia = after.cronica.slice(-5);
    evidence("TC-450", "descansos.json", log);
  });
});

describe("TC-451 [alternativo] bordes de los descansos y vigilia", () => {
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
    const run = state({ reloj: 35, pv: 1, provisiones: 50, ultimaAcampada: 35 - VIGILIA - 1 });
    expect(inVigil(ctx, run)).toBe(true);
    const o = opt(run, "acamparAlba");
    expect(o?.comoAlto).toBe(true);
    expect(o?.terminaVigilia).toBe(false);
    expect(o?.coste.provisiones).toBe(coste(run, d.alto.costePorUnidad));
    expect(o?.coste.tramos).toBe(5);
    const after = act(ctx, run, { type: "descansar", descanso: "acamparAlba" });
    expect(after.reloj).toBe(40);
    expect(clockParts(ctx.config, after.reloj)).toMatchObject({ dia: 2, franja: "alba", tramo: 1 });
    expect(after.ultimaAcampada).toBe(run.ultimaAcampada);
    expect(inVigil(ctx, after)).toBe(true);
    // Justo en el límite (10 tramos hasta el alba) ya es una acampada.
    expect(opt(state({ reloj: 30, provisiones: 50 }), "acamparAlba")?.comoAlto).toBe(false);
    log.corta = o;
  });

  it("TC-451 [alternativo] la vigilia aplica el Agotamiento a toda la compañía en la batalla y un alto no la quita", () => {
    let run = state({ reloj: 60, ultimaAcampada: 60 - VIGILIA, provisiones: 50 });
    expect(inVigil(ctx, run)).toBe(false); // exactamente vigilia.tramos: aún no
    run = act(ctx, run, { type: "descansar", descanso: "alto" });
    expect(run.reloj).toBe(63);
    expect(inVigil(ctx, run)).toBe(true);
    expect(run.cronica.some((e) => e.tipo === "vigiliaIniciada")).toBe(true);
    for (const u of run.compania) {
      expect(unitAttrs(ctx, run, u.key)[agot.attr]).toBe(
        Math.max(1, u.attrs[agot.attr] + agot.delta),
      );
    }
    const b = toBattle(ctx, run);
    const p = b.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const setup = battleSetup(ctx, b);
    for (const army of setup.armies.filter((a) => a.side === "A")) {
      army.units.forEach((u, i) => {
        const key = setup.unidades[`A${i + 1}`] ?? "";
        expect(u.attrs?.[agot.attr]).toBe(unitAttrs(ctx, b, key, p.luz)[agot.attr]);
      });
    }
    const ajustes = act(ctx, run, { type: "elegirParada", paradaId: "a1e1p0" }).pendiente;
    expect(
      ajustes?.fase === "despliegue" &&
        Object.values(ajustes.ajustes).every((l) => l.some((a) => a.causa === "vigilia")),
    ).toBe(true);
    log.vigilia = { reloj: run.reloj, ajustes };
    evidence("TC-451", "bordes.json", log);
  });
});
