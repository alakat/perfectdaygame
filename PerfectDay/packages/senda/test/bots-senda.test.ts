/**
 * TC-530 (feliz) y TC-533 (alternativo): los jugadores automáticos recorren la senda completa, y runSenda corta a
 * una política que nunca sale del mercado. REQ-075, ESP-009 §6, BRIEF-S §4.
 */
import { describe, expect, it } from "vitest";
import { POLITICAS, cauto, primeraLegal, runSenda, type Politica, type RunAction } from "../src";
import { withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const companias = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);

describe("TC-530 jugadores automáticos en la senda completa", () => {
  it("TC-530 20 sendas completas por política terminan con error null, sin abandonar y pasando por las fases de R2", () => {
    const resumen: Record<string, Record<string, number>> = {};
    for (const [nombre, politica] of Object.entries(POLITICAS)) {
      const r: Record<string, number> = { victoria: 0, derrota: 0, batallas: 0 };
      for (let seed = 1; seed <= 20; seed++) {
        const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
        const s = runSenda(ctx, { seed, companyId, politica });
        expect(s.error).toBeNull();
        expect(s.run?.fase).toBe("fin");
        expect(["victoria", "derrota"]).toContain(s.run?.resultado);
        expect(s.acciones.some((a) => a.type === "abandonar")).toBe(false);
        r[s.run?.resultado as string] = (r[s.run?.resultado as string] ?? 0) + 1;
        r.batallas = (r.batallas ?? 0) + s.batallas.length;
        for (const e of s.run?.cronica ?? []) {
          if (e.tipo === "paradaVisitada") r[e.tipoParada] = (r[e.tipoParada] ?? 0) + 1;
          if (e.tipo === "malEncuentro") r.malEncuentro = (r.malEncuentro ?? 0) + 1;
        }
      }
      resumen[nombre] = r;
    }
    evidence("TC-530", "sendas.json", resumen);
  }, 180_000);
});

describe("TC-533 cortes en la senda completa", () => {
  it("TC-533 [alternativo] una política que nunca sale del mercado corta con LIMITE_DE_ACCIONES sin lanzar", () => {
    // Mercado gratis con muchas ofertas de reclutas y una compañía sin tope: comprar siempre es legal.
    const c = withConfig(ctx, (cfg) => {
      cfg.mercado.multPrecio = 0;
      cfg.mercado.reclutas.ofertas = 40;
      cfg.compania.max = 60;
      cfg.compania.maxPorClase = 60;
      cfg.generador.pesos = { batalla: 1, elite: 0, encrucijada: 0, campamento: 0, mercado: 100 };
      cfg.rivales.presupuestoBase = 1;
    });
    const nuncaSale: Politica = (cx, run, legales) => {
      if (run.fase === "mercado") {
        return (
          legales.find((a) => a.type === "comprar") ??
          ({ type: "comprar", articuloId: "x" } as RunAction)
        );
      }
      if (run.fase === "mapa") {
        const m = legales.find(
          (a) => a.type === "elegirParada" && run.paradas[a.paradaId]?.tipo === "mercado",
        );
        if (m) return m;
      }
      return run.fase === "despliegue" || run.fase === "botin" || run.fase === "mapa"
        ? cauto(cx, run, legales)
        : primeraLegal(legales);
    };
    const maxAcciones = 30;
    let encontrada: { seed: number; acciones: number; compras: number } | null = null;
    for (let seed = 1; seed <= 20 && encontrada === null; seed++) {
      const s = runSenda(c, { seed, companyId: "guardia", politica: nuncaSale, maxAcciones });
      if (s.run?.fase !== "mercado") continue;
      expect(s.error).toBe("LIMITE_DE_ACCIONES");
      expect(s.acciones).toHaveLength(maxAcciones);
      expect(s.acciones.some((a) => a.type === "salirDelMercado")).toBe(false);
      encontrada = {
        seed,
        acciones: s.acciones.length,
        compras: s.acciones.filter((a) => a.type === "comprar").length,
      };
    }
    expect(encontrada).not.toBeNull();
    evidence("TC-533", "mercado-sin-salida.json", encontrada);
  }, 60_000);
});
