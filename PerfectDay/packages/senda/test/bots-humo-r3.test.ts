/**
 * TC-576 (humo): 20 sendas completas de «cauto» por cada una de las seis compañías con el senda.json definitivo y
 * todos los desbloqueos, más 5 por compañía en la ascensión 5. Como TC-538, con las compañías desbloqueables y las
 * ascensiones (R3). REQ-075, ESP-009 §6.
 */
import { describe, expect, it } from "vitest";
import { POLITICAS, runSenda, type Politica } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.map((c) => c.id);
const desbloqueos = ctx.config.desbloqueos.map((d) => d.id);

describe("TC-576 humo de la configuración definitiva con las seis compañías", () => {
  it("TC-576 20 sendas de cauto por compañía (y 5 en la ascensión 5): sin error, el reloj avanza y menos de un 1 % de atascadas", () => {
    const resumen: Record<string, unknown> = {};
    let batallas = 0;
    let atascadas = 0;
    for (const companyId of companias) {
      const porAscension: Record<string, unknown> = {};
      for (const [ascension, sendas] of [
        [0, 20],
        [5, 5],
      ] as const) {
        let ganadas = 0;
        let ensenanzas = 0;
        for (let seed = 1; seed <= sendas; seed++) {
          const s = runSenda(ctx, {
            seed,
            companyId,
            politica: POLITICAS.cauto as Politica,
            ascension,
            desbloqueos,
          });
          expect(s.error).toBeNull();
          expect(s.run?.fase).toBe("fin");
          expect(s.run?.reloj ?? 0).toBeGreaterThan(ctx.config.reloj.inicio);
          batallas += s.batallas.length;
          atascadas += s.batallas.filter((b) => b.atascada).length;
          if (s.run?.resultado === "victoria") ganadas += 1;
          ensenanzas += s.run?.cronica.filter((e) => e.tipo === "ensenanzaAprendida").length ?? 0;
        }
        porAscension[String(ascension)] = { sendas, ganadas, ensenanzas };
      }
      resumen[companyId] = porAscension;
    }
    expect(atascadas / batallas).toBeLessThan(0.01);
    evidence("TC-576", "humo.json", {
      minutosPorUT: ctx.config.reloj.minutosPorUT,
      plazo: ctx.config.reloj.plazo,
      batallas,
      atascadas,
      porCompania: resumen,
    });
  }, 240_000);
});
