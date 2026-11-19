/** TC-454 (HU-046, feliz) y TC-455 (HU-046, error): puntuación, guardado y abandono. */
import { describe, expect, it } from "vitest";
import { deadline, parseRun, runScore, serializeRun, type RunState } from "../src";
import { act, newRun, toBattle, winFake, withConfig, lineal } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());
const pts = ctx.config.puntuacion;

/** Senda ganada a medida con el reloj final indicado. */
function won(reloj: number): RunState {
  const r = clone(newRun(ctx, 2));
  r.resultado = "victoria";
  r.fase = "fin";
  r.reloj = reloj;
  return r as RunState;
}
const linea = (s: ReturnType<typeof runScore>, c: string) => s.lineas.find((l) => l.concepto === c);

describe("TC-454 puntuación, guardado y abandono", () => {
  it("TC-454 las horas de margen solo puntúan en una victoria antes del plazo, con su tope", () => {
    const plazo = deadline(ctx, newRun(ctx));
    const h = 3;
    const a = runScore(ctx, won(plazo - h * 60 - 5));
    expect(a.horasDeMargen).toBe(Math.min(pts.horasDeMargenMax, h));
    expect(linea(a, "horaDeMargen")?.puntos).toBe(a.horasDeMargen * pts.horaDeMargen);
    expect(runScore(ctx, won(plazo)).horasDeMargen).toBe(0);
    expect(runScore(ctx, won(plazo + 600)).horasDeMargen).toBe(0);
    const muyPronto = won(Math.max(0, plazo - (pts.horasDeMargenMax + 5) * 60));
    expect(runScore(ctx, muyPronto).horasDeMargen).toBe(
      Math.min(pts.horasDeMargenMax, Math.floor((plazo - muyPronto.reloj) / 60)),
    );
    const derrota = { ...won(plazo - 600), resultado: "derrota" as const };
    expect(runScore(ctx, derrota).horasDeMargen).toBe(0);
    evidence("TC-454", "margen.json", a);
  });

  it("TC-454 batallas, unidades vivas, cicatrices y muertes; días perfectos y maldiciones valen 0 en R1", () => {
    let r = winFake(ctx, toBattle(ctx, newRun(ctx, 3)));
    const m = clone(r);
    r = m as RunState;
    m.compania[0].cicatrices = [{ id: "cojera", attr: "MOV" }];
    const s = runScore(ctx, r);
    expect(linea(s, "batalla")).toEqual({ concepto: "batalla", cantidad: 1, puntos: pts.batalla });
    expect(linea(s, "unidadViva")?.cantidad).toBe(r.compania.length);
    expect(linea(s, "cicatriz")?.puntos).toBe(pts.cicatriz);
    expect(linea(s, "diaPerfecto")?.cantidad).toBe(0);
    expect(linea(s, "maldicion")?.cantidad).toBe(0);
    expect(s.total).toBe(s.lineas.reduce((t, l) => t + l.puntos, 0));
    expect(s.sendaPerfecta).toBe(false);
    evidence("TC-454", "puntuacion.json", s);
  });

  it("TC-454 ida y vuelta sin pérdida: reloj avanzado, descanso usado y batalla pendiente con su luz", () => {
    let r = act(ctx, newRun(ctx, 9, "circulo"), { type: "descansar", descanso: "acamparOcaso" });
    r = act(ctx, r, { type: "elegirParada", paradaId: "a1e1p0" });
    r = { ...r, descansoUsado: true };
    const b = toBattle(ctx, r);
    for (const st of [r, b]) {
      const txt = serializeRun(st);
      const back = parseRun(ctx, txt);
      expect(back.ok).toBe(true);
      if (back.ok) expect(back.run).toEqual(st);
    }
    expect(b.reloj).toBeGreaterThan(ctx.config.reloj.inicio);
    evidence("TC-454", "guardado.json", JSON.parse(serializeRun(b)));
  });

  it("TC-454 abandonar deja fase fin, resultado abandono y puntúa las unidades vivas", () => {
    const r = act(ctx, toBattle(ctx, newRun(ctx, 4)), { type: "abandonar" });
    expect(r.fase).toBe("fin");
    expect(r.resultado).toBe("abandono");
    expect(r.cronica[r.cronica.length - 1]).toEqual({
      tipo: "sendaTerminada",
      resultado: "abandono",
      paradaId: "a1e1p0",
    });
    expect(linea(runScore(ctx, r), "unidadViva")?.cantidad).toBe(r.compania.length);
  });
});

describe("TC-455 [alternativo] guardado dañado, de otra versión y de otra configuración", () => {
  it("TC-455 [alternativo] FORMATO, VERSION y CONFIG_DISTINTA sin lanzar", () => {
    const run = newRun(ctx, 6);
    const txt = serializeRun(run);
    const code = (t: string, c = ctx) => {
      const r = parseRun(c, t);
      return r.ok ? "ok" : r.code;
    };
    const res = {
      noJson: code("{roto"),
      noObjeto: code("[1,2]"),
      sinCampos: code(JSON.stringify({ version: 1 })),
      truncado: code(txt.slice(0, txt.length / 2)),
      version: code(JSON.stringify({ ...run, version: 2 })),
      config: code(
        txt,
        withConfig(ctx, (c) => (c.economia.batalla += 1)),
      ),
      bueno: code(txt),
    };
    expect(res).toEqual({
      noJson: "FORMATO",
      noObjeto: "FORMATO",
      sinCampos: "FORMATO",
      truncado: "FORMATO",
      version: "VERSION",
      config: "CONFIG_DISTINTA",
      bueno: "ok",
    });
    evidence("TC-455", "codigos.json", res);
  });
});
