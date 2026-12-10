/**
 * Sendas completas v2 (N1-11): TC-600 (100 sendas con muerte permanente), TC-601 (100 en el modo clásico) y TC-602
 * (determinismo y `legalActions` ≡ `applyAction`). Acciones legales al azar sin `abandonar` y batallas con
 * playBattle.
 */
import { describe, expect, it } from "vitest";
import { applyAction } from "../src/run";
import { serializeRun } from "../src/score";
import type { RunState } from "../src/types";
import { randomRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.filter((c) => !c.desbloqueo).map((c) => c.id);

function resumen(muertePermanente: boolean) {
  const fases: Record<string, number> = {};
  const resultados: Record<string, number> = {};
  let muertes = 0;
  let plazas = 0;
  let caidas = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
    const run = randomRun(
      ctx,
      seed,
      companyId,
      (r) => {
        fases[r.fase] = (fases[r.fase] ?? 0) + 1;
        expect(r.muertePermanente).toBe(muertePermanente);
      },
      false,
      { muertePermanente },
    );
    expect(run.fase).toBe("fin");
    expect(["victoria", "derrota"]).toContain(run.resultado);
    resultados[run.resultado] = (resultados[run.resultado] ?? 0) + 1;
    muertes += run.muertas.length;
    plazas += run.cronica.filter((e) => e.tipo === "plazaComprada").length;
    caidas += run.cronica.filter((e) => e.tipo === "unidadCaida").length;
    if (muertePermanente) {
      expect(run.cronica.some((e) => e.tipo === "unidadCaida")).toBe(false);
      for (const e of run.cronica)
        if (e.tipo === "unidadMuerta") expect(e.causa).toBe("muertePermanente");
    }
  }
  return { fases, resultados, muertes, plazasCompradas: plazas, caidas };
}

describe("TC-600 sendas completas con muerte permanente", () => {
  it("TC-600 100 sendas con acciones legales al azar terminan sin errores ni excepciones", () => {
    const r = resumen(true);
    expect(r.caidas).toBe(0);
    evidence("TC-600", "sendas-permanente.json", r);
  }, 300_000);
});

describe("TC-601 sendas completas en el modo clásico", () => {
  it("TC-601 100 sendas con acciones legales al azar terminan sin errores ni excepciones", () => {
    const r = resumen(false);
    evidence("TC-601", "sendas-clasico.json", r);
  }, 300_000);
});

describe("TC-602 determinismo y legalidad", () => {
  it("TC-602 misma semilla y mismas acciones dan la misma senda serializada, en los dos modos", () => {
    for (const muertePermanente of [true, false]) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const a = randomRun(ctx, seed, "guardia", undefined, false, { muertePermanente });
        const b = randomRun(ctx, seed, "guardia", undefined, false, { muertePermanente });
        expect(serializeRun(a)).toBe(serializeRun(b));
      }
    }
  }, 300_000);

  it("TC-602 toda acción de legalActions es aceptada por applyAction", () => {
    // Ola 7 (DEC-125): las plazas de la senda larga cuestan 240+ y al azar no se llega a comprarlas; con precios bajos
    // fijados en el test, `comprarPlaza` también se prueba.
    const ctx = withConfig(sendaCtx(), (c) => {
      c.compania.preciosPlaza = [40, 60, 80];
    });
    let probadas = 0;
    const porTipo: Record<string, number> = {};
    for (const muertePermanente of [true, false]) {
      for (let seed = 1; seed <= 20; seed++) {
        randomRun(
          ctx,
          seed,
          companias[seed % companias.length] ?? "guardia",
          (r: RunState, legales) => {
            for (const a of legales) {
              const x = applyAction(ctx, r, a);
              if (!x.ok)
                throw new Error(`${r.fase} ${JSON.stringify(a)} → ${x.code}: ${x.message}`);
              probadas++;
              porTipo[a.type] = (porTipo[a.type] ?? 0) + 1;
            }
          },
          true,
          { muertePermanente },
        );
      }
    }
    expect(porTipo.comprarPlaza ?? 0).toBeGreaterThan(0);
    evidence("TC-602", "legalidad.json", { probadas, porTipo });
  }, 300_000);
});
