/** TC-599 (REQ-072): helpers de test de v2 (ESP-012 §8.2), un `it` por helper. */
import { describe, expect, it } from "vitest";
import {
  enFase,
  fakeOutcome,
  ganarParada,
  lineal,
  newRun,
  resolve,
  resolverAscensos,
  toBattle,
  withConfig,
} from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());
const registro: Record<string, unknown> = {};

describe("TC-599 helpers de test de v2", () => {
  it("TC-599 newRun con opts: modo y plazas", () => {
    expect(newRun(ctx, 1).muertePermanente).toBe(ctx.config.modos.porDefecto === "permanente");
    expect(newRun(ctx, 1, "guardia", { muertePermanente: false }).muertePermanente).toBe(false);
    expect(newRun(ctx, 1, "guardia", { plazas: 5 }).plazas).toBe(5);
    registro.newRun = "ok";
  });

  it("TC-599 fakeOutcome con caidas y participantes", () => {
    const run = toBattle(ctx, newRun(ctx, 2));
    const fin = resolve(
      ctx,
      run,
      fakeOutcome(ctx, run, { winner: "A", time: 30, caidas: ["u1"], participantes: ["u2"] }),
    );
    const br = fin.cronica.find((e) => e.tipo === "batallaResuelta");
    expect(br?.tipo === "batallaResuelta" ? br.participantes : []).toEqual(["u2"]);
    expect(fin.muertas.map((u) => u.key)).toEqual(["u1"]);
    registro.fakeOutcome = br;
  });

  it("TC-599 resolverAscensos deja la senda fuera de la fase de ascenso", () => {
    const c = withConfig(ctx, (x) => (x.experiencia.umbrales = { "2": 1, "3": 2, "4": 3, "5": 4 }));
    const run = enFase(c, "ascenso", { seed: 3 });
    expect(run.fase).toBe("ascenso");
    expect(resolverAscensos(c, run).fase).not.toBe("ascenso");
  });

  it("TC-599 ganarParada gana todos los asaltos de la parada y resuelve los ascensos", () => {
    const run = newRun(ctx, 4);
    const enDespliegue = enFase(ctx, "despliegue", { seed: 4 });
    const fin = ganarParada(ctx, enDespliegue);
    expect(fin.fase === "botin" || fin.fase === "mapa" || fin.fase === "fin").toBe(true);
    expect(fin.cronica.filter((e) => e.tipo === "batallaResuelta").length).toBeGreaterThan(
      enDespliegue.cronica.filter((e) => e.tipo === "batallaResuelta").length,
    );
    expect(run.fase).toBe("mapa");
  });

  it("TC-599 enFase devuelve una senda válida en la fase pedida", () => {
    for (const fase of ["despliegue", "batalla", "botin", "campamento"] as const) {
      expect(enFase(ctx, fase, { seed: 5 }).fase).toBe(fase);
    }
    expect(() =>
      enFase(
        withConfig(ctx, (x) => (x.generador.pesos.mercado = 0)),
        "mercado",
        { seed: 1 },
      ),
    ).toThrow();
    evidence("TC-599", "helpers.json", registro);
  });
});
