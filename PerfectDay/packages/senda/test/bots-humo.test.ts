/**
 * TC-538 (humo): 20 sendas completas de «cauto» por compañía inicial con el senda.json real. Sustituye a TC-480
 * (humo de un acto de R1). REQ-075, ESP-009 §6.
 */
import { describe, expect, it } from "vitest";
import { POLITICAS, runSenda, type Politica } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);

describe("TC-538 humo de la configuración calibrada de la senda completa", () => {
  it("TC-538 20 sendas de cauto por compañía con el senda.json real: sin error, el reloj avanza y menos de un 1 % de atascadas", () => {
    const resumen: Record<string, unknown> = {};
    let batallas = 0;
    let atascadas = 0;
    for (const companyId of companias) {
      let ganadas = 0;
      let actos = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const s = runSenda(ctx, { seed, companyId, politica: POLITICAS.cauto as Politica });
        expect(s.error).toBeNull();
        expect(s.run?.fase).toBe("fin");
        expect(s.run?.reloj ?? 0).toBeGreaterThan(ctx.config.reloj.inicio);
        batallas += s.batallas.length;
        atascadas += s.batallas.filter((b) => b.atascada).length;
        if (s.run?.resultado === "victoria") ganadas += 1;
        actos += new Set(s.run?.visitadas.map((id) => s.run?.paradas[id]?.acto)).size;
      }
      resumen[companyId] = { sendas: 20, ganadas, actosPorSenda: actos / 20 };
    }
    expect(atascadas / batallas).toBeLessThan(0.01);
    evidence("TC-538", "humo.json", {
      minutosPorUT: ctx.config.reloj.minutosPorUT,
      plazo: ctx.config.reloj.plazo,
      actos: ctx.config.actos.length,
      batallas,
      atascadas,
      porCompania: resumen,
    });
  }, 240_000);
});
