/**
 * TC-598 (HU-048): guardado de la senda (ESP-012 §4.4, regla 12): `RunState.version` 3 (DEC-137, sin
 * `ultimaAcampada`), ida y vuelta por serializeRun y parseRun, y VERSION para cualquier otro formato.
 */
import { describe, expect, it } from "vitest";
import { parseRun, serializeRun } from "../src/score";
import type { Fase, RunState } from "../src/types";
import { enFase, newRun, randomRun } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

describe("TC-598 guardado versión 3", () => {
  it("TC-598 ida y vuelta de 20 sendas en fases distintas", () => {
    const fases: Fase[] = [
      "mapa",
      "despliegue",
      "batalla",
      "botin",
      "campamento",
      "mercado",
      "encrucijada",
    ];
    const sendas: RunState[] = [];
    for (let i = 0; i < 14; i++) {
      const fase = fases[i % fases.length] as Fase;
      sendas.push(enFase(ctx, fase, { seed: 1 + i * 3, muertePermanente: i % 2 === 0 }));
    }
    for (let seed = 1; sendas.length < 20; seed++) sendas.push(randomRun(ctx, seed, "guardia"));
    const resumen = sendas.map((r) => {
      expect(r.version).toBe(3);
      const v = parseRun(ctx, serializeRun(r));
      if (!v.ok) throw new Error(v.code);
      expect(v.run).toEqual(r);
      return {
        fase: r.fase,
        muertePermanente: r.muertePermanente,
        plazas: r.plazas,
        reloj: r.reloj,
      };
    });
    expect(new Set(resumen.map((x) => x.fase)).size).toBeGreaterThanOrEqual(fases.length);
    evidence("TC-598", "ida-y-vuelta.json", resumen);
  });

  it("TC-598 un guardado v1 real (construido a mano con version 1) da VERSION; también sin versión o con otra", () => {
    const v3 = JSON.parse(serializeRun(newRun(ctx, 3))) as Record<string, unknown>;
    const v1 = {
      ...v3,
      version: 1,
      reloj: 360,
      ultimaAcampada: 360,
      diaEnCurso: { dia: 1, batallas: 0, caidas: 0 },
      compania: (v3.compania as Record<string, unknown>[]).map(({ experiencia, ...u }) => ({
        ...u,
        galones: experiencia,
      })),
    };
    delete (v1 as Record<string, unknown>).muertePermanente;
    delete (v1 as Record<string, unknown>).plazas;
    const sin = { ...v3 };
    delete sin.version;
    const codigos = {
      v1: parseRun(ctx, JSON.stringify(v1)),
      v2: parseRun(ctx, JSON.stringify({ ...v3, version: 2, ultimaAcampada: 0 })),
      v4: parseRun(ctx, JSON.stringify({ ...v3, version: 4 })),
      sinVersion: parseRun(ctx, JSON.stringify(sin)),
    };
    expect(codigos).toEqual({
      v1: { ok: false, code: "VERSION" },
      v2: { ok: false, code: "VERSION" },
      v4: { ok: false, code: "VERSION" },
      sinVersion: { ok: false, code: "VERSION" },
    });
    evidence("TC-598", "version.json", codigos);
  });
});
