/** TC-480 (humo): 30 sendas de «cauto» por compañía con el senda.json real. REQ-075, ESP-009 §6. */
import { describe, expect, it } from "vitest";
import { POLITICAS, runSenda, type Politica } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.map((c) => c.id);

describe("TC-480 humo de la configuración calibrada", () => {
  it("TC-480 30 sendas de cauto por compañía con el senda.json real: sin error, el reloj avanza y menos de un 1 % de atascadas", () => {
    const resumen: Record<string, unknown> = {};
    let batallas = 0;
    let atascadas = 0;
    for (const companyId of companias) {
      let ganadas = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const s = runSenda(ctx, { seed, companyId, politica: POLITICAS.cauto as Politica });
        expect(s.error).toBeNull();
        expect(s.run?.reloj ?? 0).toBeGreaterThan(ctx.config.reloj.inicio);
        batallas += s.batallas.length;
        atascadas += s.batallas.filter((b) => b.atascada).length;
        if (s.run?.resultado === "victoria") ganadas += 1;
      }
      resumen[companyId] = { sendas: 30, ganadas };
    }
    expect(atascadas / batallas).toBeLessThan(0.01);
    evidence("TC-480", "humo.json", {
      minutosPorUT: ctx.config.reloj.minutosPorUT,
      plazo: ctx.config.reloj.plazo,
      batallas,
      atascadas,
      porCompania: resumen,
    });
  }, 120_000);
});
