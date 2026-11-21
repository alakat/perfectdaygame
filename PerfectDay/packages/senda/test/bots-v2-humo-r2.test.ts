/**
 * TC-759 (humo): 20 sendas por política (las seis, con «ancho», «alto» y «nocturno») y modo con la configuración
 * final de la calibración de R2 (pasos 2 a 5 de ESP-012 §9 y repetición del paso 1 con los objetivos de DEC-082), sin
 * errores. No comprueba indicadores (ESP-012 §8.1). REQ-082, BRIEF-S §5 (S2-05).
 */
import { describe, expect, it } from "vitest";
import { POLITICAS, runSenda } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);

describe("TC-759 humo de la configuración de la calibración de R2", () => {
  it("TC-759 20 sendas por política y modo con el senda.json real: sin error, sin abandonar y con métricas por asalto", () => {
    const resumen: Record<string, Record<string, number>> = {};
    for (const [nombre, politica] of Object.entries(POLITICAS)) {
      for (const muertePermanente of [true, false]) {
        const r = { victoria: 0, derrota: 0, batallas: 0, asaltos: 0, atascadas: 0 };
        for (let seed = 1; seed <= 20; seed++) {
          const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
          const s = runSenda(ctx, { seed, companyId, politica, muertePermanente });
          expect(s.error).toBeNull();
          expect(s.run?.fase).toBe("fin");
          expect(s.run?.muertePermanente).toBe(muertePermanente);
          expect(["victoria", "derrota"]).toContain(s.run?.resultado);
          expect(s.acciones.some((a) => a.type === "abandonar")).toBe(false);
          for (const b of s.batallas) expect(b.metricas).toHaveLength(b.asaltos);
          r[s.run?.resultado as "victoria" | "derrota"] += 1;
          r.batallas += s.batallas.length;
          r.asaltos += s.batallas.reduce((n, b) => n + b.asaltos, 0);
          r.atascadas += s.batallas.filter((b) => b.atascada).length;
        }
        resumen[`${nombre}/${muertePermanente ? "permanente" : "clasico"}`] = r;
      }
    }
    const R = ctx.config.rivales;
    evidence("TC-759", "humo.json", {
      rivales: {
        presupuestoBase: R.presupuestoBase,
        presupuestoPorParada: R.presupuestoPorParada,
        unidadesMin: R.unidadesMin,
        unidadesMax: R.unidadesMax,
        sentencia: R.sentencia,
        rangoMaxRival: ctx.config.actos.map((a) => a.rangoMaxRival),
      },
      experiencia: ctx.config.experiencia.umbrales,
      preciosPlaza: ctx.config.compania.preciosPlaza,
      economia: ctx.config.economia,
      porPoliticaYModo: resumen,
    });
  }, 400_000);
});
