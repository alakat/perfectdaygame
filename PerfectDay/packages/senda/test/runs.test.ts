/** TC-456 (HU-046, feliz): 200 sendas completas con acciones legales al azar y batallas con playBattle. */
import { describe, expect, it } from "vitest";
import { randomRun } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

describe("TC-456 sendas completas al azar", () => {
  it("TC-456 200 sendas (semillas 1 a 200, compañías alternadas) terminan sin excepción y el reloj no retrocede", () => {
    const companias = ctx.config.companias.map((c) => c.id);
    const resumen = { victoria: 0, derrota: 0, descansos: 0, batallas: 0, atascadas: 0 };
    const muestras: unknown[] = [];
    for (let seed = 1; seed <= 200; seed++) {
      const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
      let reloj = -Infinity;
      const run = randomRun(ctx, seed, companyId, (r) => {
        expect(r.reloj).toBeGreaterThanOrEqual(reloj);
        reloj = r.reloj;
      });
      expect(run.fase).toBe("fin");
      expect(["victoria", "derrota"]).toContain(run.resultado);
      expect(run.reloj).toBeGreaterThanOrEqual(reloj);
      let previo = ctx.config.reloj.inicio;
      for (const e of run.cronica) {
        if (e.tipo !== "relojAvanzado") continue;
        expect(e.reloj).toBeGreaterThan(previo);
        previo = e.reloj;
      }
      resumen[run.resultado as "victoria" | "derrota"] += 1;
      for (const e of run.cronica) {
        if (e.tipo === "descansoHecho") resumen.descansos += 1;
        if (e.tipo === "batallaResuelta") {
          resumen.batallas += 1;
          if (e.motivo === "atascada") resumen.atascadas += 1;
        }
      }
      if (seed <= 3)
        muestras.push({
          seed,
          companyId,
          resultado: run.resultado,
          reloj: run.reloj,
          cronica: run.cronica,
        });
    }
    expect(resumen.victoria + resumen.derrota).toBe(200);
    evidence("TC-456", "resumen.json", resumen);
    evidence("TC-456", "muestras.json", muestras);
  }, 180_000);
});
