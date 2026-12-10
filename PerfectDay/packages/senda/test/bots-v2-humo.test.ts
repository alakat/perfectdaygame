/**
 * TC-653 (humo): 20 sendas por política y modo con la configuración final de la calibración parcial de R1 (pasos 1 y
 * 1b de ESP-012 §9), sin errores. REQ-082, BRIEF-S §4 (S1-04).
 */
import { describe, expect, it } from "vitest";
import { POLITICAS, runSenda } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);

describe("TC-653 humo de la configuración de la calibración parcial", () => {
  it("TC-653 20 sendas por política y modo con el senda.json real: sin error, sin abandonar, el reloj avanza y menos de un 1 % de atascadas", () => {
    const resumen: Record<string, Record<string, number>> = {};
    let batallas = 0;
    let atascadas = 0;
    for (const [nombre, politica] of Object.entries(POLITICAS)) {
      for (const muertePermanente of [true, false]) {
        const r = { victoria: 0, derrota: 0, batallas: 0, ascensos: 0, plazas: 0, reclutas: 0 };
        for (let seed = 1; seed <= 20; seed++) {
          const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
          const s = runSenda(ctx, { seed, companyId, politica, muertePermanente });
          expect(s.error).toBeNull();
          expect(s.run?.fase).toBe("fin");
          expect(s.run?.muertePermanente).toBe(muertePermanente);
          expect(["victoria", "derrota"]).toContain(s.run?.resultado);
          expect(s.acciones.some((a) => a.type === "abandonar")).toBe(false);
          expect(s.run?.reloj ?? 0).toBeGreaterThan(0);
          r[s.run?.resultado as "victoria" | "derrota"] += 1;
          r.batallas += s.batallas.length;
          batallas += s.batallas.length;
          atascadas += s.batallas.filter((b) => b.atascada).length;
          for (const e of s.run?.cronica ?? []) {
            if (e.tipo === "ascenso") r.ascensos += 1;
            if (e.tipo === "plazaComprada") r.plazas += 1;
            if (e.tipo === "unidadReclutada") r.reclutas += 1;
          }
        }
        resumen[`${nombre}/${muertePermanente ? "permanente" : "clasico"}`] = r;
      }
    }
    expect(atascadas / batallas).toBeLessThan(0.01);
    evidence("TC-653", "humo.json", {
      experiencia: ctx.config.experiencia,
      reloj: {
        utPorTramo: ctx.config.reloj.utPorTramo,
        marchas: ctx.config.reloj.marchas,
        plazo: ctx.config.reloj.plazo,
      },
      alto: ctx.config.descansos.alto,
      entrenar: ctx.config.descansos.campamento.entrenar,
      batallas,
      atascadas,
      porPoliticaYModo: resumen,
    });
  }, 900_000); // ola 7: sendas tres veces más largas
});
