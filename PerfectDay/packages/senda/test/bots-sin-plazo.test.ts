/** TC-1422 (DEC-137, ESP-015 §3): bots e informe de balance sin plazo ni vigilia. */
import { describe, expect, it } from "vitest";
import {
  POLITICAS,
  construirInforme,
  informeMarkdown,
  resumirSenda,
  runSenda,
  type Politica,
} from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

describe("TC-1422 bots e informe sin plazo ni vigilia", () => {
  it("TC-1422 el informe de bots no tiene columnas de plazo ni de vigilia y 20 sendas del bot cauto terminan sin error", () => {
    const resultados = Array.from({ length: 20 }, (_, i) => {
      const seed = i + 1;
      const res = runSenda(ctx, {
        seed,
        companyId: "guardia",
        politica: POLITICAS.cauto as Politica,
      });
      return { seed, res };
    });
    const errores = resultados.filter((x) => x.res.error !== null || x.res.run === null);
    expect(errores.map((x) => `${x.seed}: ${x.res.error}`)).toEqual([]);
    for (const { res } of resultados) expect(res.run?.resultado).not.toBe("en_curso");
    const resumenes = resultados.map(({ seed, res }) =>
      resumirSenda(ctx, { politica: "cauto", companyId: "guardia", seed }, res),
    );
    for (const r of resumenes) {
      expect(r).not.toHaveProperty("plazo");
      expect(r).not.toHaveProperty("tramosVigilia");
      for (const b of r.batallas) expect(b).not.toHaveProperty("conRecargo");
    }
    const informe = construirInforme(resumenes, {
      ronda: 1,
      fecha: "2026-12-19",
      config: ctx.config,
    });
    const md = informeMarkdown(informe);
    expect(md).not.toMatch(/plazo/i);
    expect(md).not.toMatch(/vigilia/i);
    expect(md).not.toMatch(/recargo/i);
    expect(informe.configuracion).not.toHaveProperty("plazo");
    evidence("TC-1422", "informe-cauto-20.md", md);
    evidence(
      "TC-1422",
      "sendas-cauto-20.json",
      resultados.map(({ seed, res }) => ({
        seed,
        resultado: res.run?.resultado,
        reloj: res.run?.reloj,
      })),
    );
  }, 300_000);
});
