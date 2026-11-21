/** TC-454 (HU-046, feliz) y TC-455 (HU-046, error): puntuación, guardado y abandono. */
import { describe, expect, it } from "vitest";
import { deadline, parseRun, runScore, serializeRun, type RunState } from "../src";
import { act, lineal, newRun, resolverAscensos, toBattle, winFake, withConfig } from "./helpers";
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
  it("TC-454 los tramos de margen solo puntúan en una victoria antes del plazo, con su tope", () => {
    const plazo = deadline(ctx, newRun(ctx));
    const t = Math.min(3, plazo - 1);
    const a = runScore(ctx, won(plazo - t));
    expect(a.tramosDeMargen).toBe(Math.min(pts.tramosDeMargenMax, t));
    expect(linea(a, "tramoDeMargen")?.puntos).toBe(a.tramosDeMargen * pts.tramoDeMargen);
    expect(runScore(ctx, won(plazo)).tramosDeMargen).toBe(0);
    expect(runScore(ctx, won(plazo + 10)).tramosDeMargen).toBe(0);
    const muyPronto = won(Math.max(0, plazo - (pts.tramosDeMargenMax + 5)));
    expect(runScore(ctx, muyPronto).tramosDeMargen).toBe(
      Math.min(pts.tramosDeMargenMax, plazo - muyPronto.reloj),
    );
    const derrota = { ...won(Math.max(0, plazo - 10)), resultado: "derrota" as const };
    expect(runScore(ctx, derrota).tramosDeMargen).toBe(0);
    evidence("TC-454", "margen.json", a);
  });

  it("TC-454 batallas, unidades vivas, cicatrices y muertes; días perfectos y maldiciones valen 0 en R1", () => {
    let r = resolverAscensos(ctx, winFake(ctx, toBattle(ctx, newRun(ctx, 3))));
    const m = clone(r);
    r = m as RunState;
    m.compania[0].cicatrices = [{ id: "cojera", attr: "MOV" }];
    const s = runScore(ctx, r);
    expect(linea(s, "batalla")).toEqual({ concepto: "batalla", cantidad: 1, puntos: pts.batalla });
    expect(linea(s, "unidadViva")?.cantidad).toBe(r.compania.length);
    expect(linea(s, "cicatriz")?.puntos).toBe(pts.cicatriz);
    expect(linea(s, "diaPerfecto")?.cantidad).toBe(0);
    expect(linea(s, "maldicion")?.cantidad).toBe(0);
    expect(s.multiplicador).toBe(
      r.muertePermanente ? ctx.config.modos.muertePermanente.multPuntuacion : 1,
    );
    expect(s.total).toBe(Math.round(s.lineas.reduce((t, l) => t + l.puntos, 0) * s.multiplicador));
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
    expect(b.reloj).toBeGreaterThan(newRun(ctx, 9, "circulo").reloj);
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
      sinCampos: code(JSON.stringify({ version: 2 })),
      truncado: code(txt.slice(0, txt.length / 2)),
      version: code(JSON.stringify({ ...run, version: 1 })),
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
