/**
 * TC-484 (HU-045, feliz) y TC-485 (HU-045, error): varios días, día perfecto, vigilia y campamento; errores del
 * campamento. Estados a medida con un reloj de prueba fijado en el test (10 tramos por franja: día de 40 tramos,
 * alba en el tramo 0; 10 UT por tramo; vigilia de 40 tramos; acampada mínima de 10); el resto de números sale de
 * ctx.config.
 */
import { describe, expect, it } from "vitest";
import { applyAction, inVigil, legalActions, type RunEvent, type RunState } from "../src";
import {
  act,
  fakeOutcome,
  lineal,
  newRun,
  resolve,
  resolverAscensos,
  toBattle,
  withConfig,
} from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = withConfig(lineal(sendaCtx()), (c) => {
  c.reloj.tramosPorFranja = 10;
  c.reloj.utPorTramo = 10;
  c.reloj.tramosMinBatalla = 1;
  c.reloj.vigilia.tramos = 40;
  c.descansos.acampar.minimoTramos = 10;
});
const cfg = ctx.config;
const DIA = 40;
const alba = (k: number) => k * DIA;
const afl = cfg.aflicciones.lista.find((a) => a.id !== cfg.reloj.vigilia.afliccion)?.id ?? "";

/** Senda a medida en el mapa (ante la etapa `etapa`), con cambios. */
function at(etapa: number, f: (r: ReturnType<typeof clone>) => void = () => {}): RunState {
  const r = clone(newRun(ctx, 3, "guardia"));
  r.visitadas = Array.from({ length: etapa - 1 }, (_, i) => `a1e${i + 1}p0`);
  f(r);
  return r as RunState;
}
const camp = (f?: (r: ReturnType<typeof clone>) => void) =>
  act(ctx, at(4, f), { type: "elegirParada", paradaId: "a1e4p0" });
const ofTipo = <T extends RunEvent["tipo"]>(ev: readonly RunEvent[], t: T) =>
  ev.filter((e): e is Extract<RunEvent, { tipo: T }> => e.tipo === t);

describe("TC-484 varios días, día perfecto y campamento", () => {
  const dp = cfg.reloj.diaPerfecto;

  it("TC-484 un día con las batallas de diaPerfecto y como mucho maxBajas bajas es perfecto y da sus provisiones al cruzar el alba", () => {
    const run = at(2, (r) => {
      r.reloj = alba(1) - 1;
      r.ultimaAcampada = r.reloj;
      r.diaEnCurso = { dia: 1, batallas: dp.batallas, bajas: dp.maxBajas };
    });
    const res = applyAction(ctx, run, { type: "descansar", descanso: "alto" });
    if (!res.ok) throw new Error(res.code);
    const [cierre] = ofTipo(res.eventos, "diaCerrado");
    expect(cierre).toEqual({
      tipo: "diaCerrado",
      dia: 1,
      batallas: dp.batallas,
      bajas: dp.maxBajas,
      perfecto: true,
    });
    expect(res.run.diasCerrados).toBe(1);
    expect(res.run.diasPerfectos).toBe(1);
    expect(res.run.diaEnCurso).toEqual({ dia: 2, batallas: 0, bajas: 0 });
    const premio = ofTipo(res.eventos, "provisionesCambiadas").find(
      (e) => e.causa === "diaPerfecto",
    );
    expect(premio?.cantidad).toBe(dp.provisiones);
    evidence("TC-484", "dia-perfecto.json", res.eventos);
  });

  it("TC-484 con más de maxBajas bajas o con menos batallas el día no es perfecto", () => {
    const casos = [{ batallas: dp.batallas, bajas: dp.maxBajas + 1 }];
    if (dp.batallas > 0) casos.push({ batallas: dp.batallas - 1, bajas: 0 });
    for (const d of casos) {
      const run = at(2, (r) => {
        r.reloj = alba(1) - 1;
        r.ultimaAcampada = r.reloj;
        r.diaEnCurso = { dia: 1, ...d };
      });
      const res = applyAction(ctx, run, { type: "descansar", descanso: "alto" });
      if (!res.ok) throw new Error(res.code);
      expect(ofTipo(res.eventos, "diaCerrado")[0]?.perfecto).toBe(false);
      expect(res.run.diasPerfectos).toBe(0);
      expect(
        ofTipo(res.eventos, "provisionesCambiadas").some((e) => e.causa === "diaPerfecto"),
      ).toBe(false);
    }
  });

  it("TC-484 una batalla que empieza antes del alba y termina después cuenta para el día en que empezó", () => {
    // Llega en el tramo 39 (último de la noche del día 1); 60 UT a 10 UT por tramo la llevan al tramo 45.
    let run = at(1, (r) => {
      r.reloj = alba(1) - 1 - (r.paradas.a1e1p0.entrada as number);
      r.ultimaAcampada = r.reloj;
      r.diaEnCurso = { dia: 1, batallas: Math.max(0, dp.batallas - 1), bajas: 0 };
    });
    run = toBattle(ctx, run);
    expect(run.reloj).toBe(alba(1) - 1);
    const res = resolve(ctx, run, fakeOutcome(ctx, run, { winner: "A", time: 60 }));
    expect(res.reloj).toBe(alba(1) + 5);
    const cierre = ofTipo(res.cronica, "diaCerrado")[0];
    expect(cierre?.dia).toBe(1);
    expect(cierre?.batallas).toBe(Math.max(0, dp.batallas - 1) + 1);
    expect(cierre?.perfecto).toBe(Math.max(0, dp.batallas - 1) + 1 >= dp.batallas);
    expect(res.diaEnCurso.dia).toBe(2);
    expect(res.diaEnCurso.batallas).toBe(0);
    evidence("TC-484", "batalla-de-madrugada.json", ofTipo(res.cronica, "diaCerrado"));
  });

  it("TC-484 la vigilia sigue a lo largo de varios días y cada alba cerrada se anota", () => {
    const run = at(2, (r) => {
      r.reloj = alba(2) - 1;
      r.ultimaAcampada = 0;
      r.diaEnCurso = { dia: 2, batallas: 0, bajas: 0 };
      r.diasCerrados = 1;
    });
    expect(inVigil(ctx, run)).toBe(true);
    const next = act(ctx, run, { type: "descansar", descanso: "alto" });
    expect(inVigil(ctx, next)).toBe(true);
    expect(next.diasCerrados).toBe(2);
    expect(next.diaEnCurso.dia).toBe(3);
  });

  it("TC-484 el campamento cobra los descansos a factorCoste, sin riesgo, y acampar quita aflicciones", () => {
    const run = camp((r) => {
      r.reloj = 15;
      r.compania[0].aflicciones = [{ id: afl, restantes: 2 }];
    });
    const p = run.pendiente;
    if (p?.fase !== "campamento") throw new Error("sin campamento");
    const d = cfg.descansos;
    const n = run.compania.length;
    for (const o of p.descansos) {
      const tarifa = o.descanso === "alto" || o.comoAlto ? d.alto : d.acampar;
      expect(o.coste.provisiones).toBe(
        Math.ceil(tarifa.costePorUnidad * n * d.multPrecio * d.campamento.factorCoste - 1e-9),
      );
      expect(o.riesgo).toBe(0);
      expect(o.disponible).toBe(true);
    }
    const res = applyAction(ctx, run, { type: "campamento", accion: "acamparAlba" });
    if (!res.ok) throw new Error(res.code);
    expect(res.run.compania[0]?.aflicciones).toHaveLength(0);
    expect(ofTipo(res.eventos, "afliccionPasada")[0]?.causa).toBe("campamento");
    expect(ofTipo(res.eventos, "descansoHecho")[0]?.lugar).toBe("campamento");
    expect(res.run.fase).toBe("mapa");
    // El descanso al raso del tramo siguiente sigue disponible.
    expect(legalActions(ctx, res.run).some((a) => a.type === "descansar")).toBe(true);
    evidence("TC-484", "campamento-acampar.json", { opciones: p.descansos, eventos: res.eventos });
  });

  it("TC-484 entrenar avanza entrenar.tramos, cobra su precio y da su experiencia; seguir no cambia nada", () => {
    const run = camp((r) => (r.reloj = 15));
    const t = cfg.descansos.campamento.entrenar;
    const precio = Math.ceil(t.coste * cfg.descansos.multPrecio - 1e-9);
    const next = act(ctx, run, { type: "campamento", accion: "entrenar", unidad: "u2" });
    expect(next.reloj - run.reloj).toBe(t.tramos);
    expect(run.provisiones - next.provisiones).toBe(precio);
    const antes = run.compania.find((u) => u.key === "u2")?.experiencia ?? 0;
    expect(next.compania.find((u) => u.key === "u2")?.experiencia).toBe(antes + t.experiencia);
    expect(resolverAscensos(ctx, next).fase).toBe("mapa");
    const seguir = act(ctx, run, { type: "campamento", accion: "seguir" });
    expect(seguir.reloj).toBe(run.reloj);
    expect(seguir.provisiones).toBe(run.provisiones);
    expect(resolverAscensos(ctx, seguir).fase).toBe("mapa");
  });
});

describe("TC-485 [alternativo] errores del campamento", () => {
  it("TC-485 [alternativo] entrenar sin unidad, sin provisiones, segunda acción y acampada corta", () => {
    const run = camp((r) => (r.reloj = 15));
    const code = (r: RunState, a: Parameters<typeof applyAction>[2]) => {
      const x = applyAction(ctx, r, a);
      return x.ok ? "ok" : x.code;
    };
    const out: Record<string, string> = {};
    out.sinUnidad = code(run, { type: "campamento", accion: "entrenar" });
    expect(out.sinUnidad).toBe("FALTA_UNIDAD");
    const pobre = camp((r) => {
      r.reloj = 15;
      r.provisiones = 0;
    });
    out.sinProvisiones = code(pobre, { type: "campamento", accion: "entrenar", unidad: "u1" });
    expect(out.sinProvisiones).toBe("PROVISIONES_INSUFICIENTES");
    const tras = act(ctx, run, { type: "campamento", accion: "seguir" });
    out.segunda = code(tras, { type: "campamento", accion: "alto" });
    expect(out.segunda).toBe("FASE_INCORRECTA");
    // Acampada corta (llega al tramo 35: 5 tramos hasta el alba, menos que minimoTramos): vale como alto y no
    // quita aflicciones.
    const corta = camp((r) => {
      r.reloj = alba(1) - 5 - (r.paradas.a1e3p0.siguientes[0].tramos as number);
      r.compania[0].aflicciones = [{ id: afl, restantes: 2 }];
    });
    const p = corta.pendiente;
    if (p?.fase !== "campamento") throw new Error("sin campamento");
    expect(corta.reloj).toBe(alba(1) - 5);
    expect(p.descansos.find((d) => d.descanso === "acamparAlba")?.comoAlto).toBe(true);
    const res = act(ctx, corta, { type: "campamento", accion: "acamparAlba" });
    expect(res.compania[0]?.aflicciones).toHaveLength(1);
    evidence("TC-485", "errores-campamento.json", out);
  });
});
