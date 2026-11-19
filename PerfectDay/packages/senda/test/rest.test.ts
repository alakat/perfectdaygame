/** TC-450 (HU-045 y HU-048, feliz) y TC-451 (HU-045 y HU-048, error): descansos de pago al raso y vigilia. */
import type { Attr } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  awakeMinutes,
  battleSetup,
  inVigil,
  legalActions,
  restOptions,
  unitAttrs,
  unitMaxPv,
  type RunState,
  type TipoDescanso,
} from "../src";
import { act, newRun, sinAscensos, toBattle, winFake, withConfig, lineal } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

// Agotamiento de prueba sobre la iniciativa, sin depender del valor real.
const ctx = withConfig(lineal(sendaCtx()), (c) => {
  const a = c.aflicciones.lista.find((x: { id: string }) => x.id === c.reloj.vigilia.afliccion);
  a.efecto = { kind: "atributo", attr: "INI", delta: -1 };
});
const d = ctx.config.descansos;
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

  it("TC-450 un alto suma sus minutos, cura su fracción y cobra por unidad; restOptions lo anuncia", () => {
    const run = state({ reloj: 600, pv: 1, provisiones: 50 });
    const o = opt(run, "alto");
    const after = act(ctx, run, { type: "descansar", descanso: "alto" });
    expect(after.reloj - run.reloj).toBe(d.alto.minutos);
    expect(o?.hasta).toBe(after.reloj);
    expect(run.provisiones - after.provisiones).toBe(coste(run, d.alto.costePorUnidad));
    expect(o?.coste.provisiones).toBe(coste(run, d.alto.costePorUnidad));
    expect(o?.coste.minutos).toBe(d.alto.minutos);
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
    log.alto = { opcion: o, eventos: after.cronica.slice(-6) };
  });

  it("TC-450 acampar hasta el alba y hasta el ocaso llevan a la primera hora de destino posterior", () => {
    for (const [t, desde, destino] of [
      ["acamparAlba", 1200, d.acampar.hastaAlba],
      ["acamparOcaso", 400, d.acampar.hastaOcaso],
    ] as const) {
      const run = state({ reloj: desde, pv: 1, provisiones: 50 });
      const o = opt(run, t);
      const after = act(ctx, run, { type: "descansar", descanso: t });
      expect(after.reloj % 1440).toBe(destino);
      expect(after.reloj).toBeGreaterThan(run.reloj);
      expect(after.reloj - run.reloj).toBeLessThanOrEqual(1440);
      expect(o?.hasta).toBe(after.reloj);
      const corta = after.reloj - run.reloj < d.acampar.minimoMinutos;
      const tarifa = corta ? d.alto : d.acampar;
      expect(o?.comoAlto).toBe(corta);
      expect(run.provisiones - after.provisiones).toBe(coste(run, tarifa.costePorUnidad));
      for (const u of after.compania) {
        expect(u.pv).toBe(
          Math.min(
            unitMaxPv(ctx, after, u.key),
            1 + Math.round(tarifa.cura * unitMaxPv(ctx, after, u.key)),
          ),
        );
      }
      if (!corta) expect(after.ultimaAcampada).toBe(after.reloj);
      log[t] = { opcion: o, reloj: after.reloj };
    }
  });

  it("TC-450 acampar termina la vigilia y unitAttrs deja de aplicar el Agotamiento", () => {
    const horas = ctx.config.reloj.vigilia.horas * 60;
    const run = state({
      reloj: 1200 + 1440,
      ultimaAcampada: 1200 + 1440 - horas - 1,
      provisiones: 50,
    });
    expect(inVigil(ctx, run)).toBe(true);
    const base = run.compania[0];
    expect(unitAttrs(ctx, run, "u1")[agot.attr]).toBe(
      Math.max(1, (base?.attrs[agot.attr] ?? 0) + agot.delta),
    );
    expect(opt(run, "acamparAlba")?.terminaVigilia).toBe(true);
    const after = act(ctx, run, { type: "descansar", descanso: "acamparAlba" });
    expect(inVigil(ctx, after)).toBe(false);
    expect(awakeMinutes(after)).toBe(0);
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
    const next = act(ctx, winFake(ctx, toBattle(ctx, run)), {
      type: "elegirBotin",
      opcionId: "provisiones",
    });
    const enMapa = sinAscensos(ctx, next);
    expect(enMapa.descansoUsado).toBe(false);
    expect(legalActions(ctx, enMapa).filter((a) => a.type === "descansar")).toHaveLength(3);
    log.usado = r.ok ? null : r.code;
  });

  it("TC-451 [alternativo] sin provisiones no cobra ni cura, pero el reloj avanza", () => {
    const run = state({ reloj: 1200, pv: 1, provisiones: 0 });
    const o = opt(run, "acamparAlba");
    expect(o?.pagado).toBe(false);
    expect(o?.cura).toBe(0);
    const after = act(ctx, run, { type: "descansar", descanso: "acamparAlba" });
    expect(after.provisiones).toBe(0);
    expect(after.reloj).toBe(o?.hasta);
    for (const u of after.compania) expect(u.pv).toBe(1);
    const ev = after.cronica.find((e) => e.tipo === "descansoHecho");
    expect(ev?.tipo === "descansoHecho" && ev.pagado).toBe(false);
    log.sinProvisiones = ev;
  });

  it("TC-451 [alternativo] una acampada de menos de minimoMinutos vale como un alto", () => {
    const desde = 1440 + d.acampar.hastaAlba - Math.max(1, Math.floor(d.acampar.minimoMinutos / 2));
    const horas = ctx.config.reloj.vigilia.horas * 60;
    const run = state({ reloj: desde, pv: 1, provisiones: 50, ultimaAcampada: desde - horas - 1 });
    expect(inVigil(ctx, run)).toBe(true);
    const o = opt(run, "acamparAlba");
    expect(o?.comoAlto).toBe(true);
    expect(o?.terminaVigilia).toBe(false);
    expect(o?.coste.provisiones).toBe(coste(run, d.alto.costePorUnidad));
    const after = act(ctx, run, { type: "descansar", descanso: "acamparAlba" });
    expect(after.reloj % 1440).toBe(d.acampar.hastaAlba);
    expect(after.ultimaAcampada).toBe(run.ultimaAcampada);
    expect(inVigil(ctx, after)).toBe(true);
    log.corta = o;
  });

  it("TC-451 [alternativo] la vigilia aplica el Agotamiento a toda la compañía en la batalla y un alto no la quita", () => {
    const horas = ctx.config.reloj.vigilia.horas * 60;
    let run = state({ reloj: 1500, ultimaAcampada: 1500 - horas, provisiones: 50 });
    expect(inVigil(ctx, run)).toBe(false); // exactamente las horas: aún no
    run = act(ctx, run, { type: "descansar", descanso: "alto" });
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
    const ajustes =
      run.compania.length > 0
        ? act(ctx, run, { type: "elegirParada", paradaId: "a1e1p0" }).pendiente
        : null;
    expect(
      ajustes?.fase === "despliegue" &&
        Object.values(ajustes.ajustes).every((l) => l.some((a) => a.causa === "vigilia")),
    ).toBe(true);
    log.vigilia = { reloj: run.reloj, ajustes };
    evidence("TC-451", "bordes.json", log);
  });
});
