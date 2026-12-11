/**
 * Ola 4, P-12 (DEC-111 propuesta): la crónica de una senda terminada, parada a parada, la da el núcleo con nombres
 * (no ids) para que la web de la crónica se pinte sin la configuración. TC-1105.
 */
import { describe, expect, it } from "vitest";
import {
  POLITICAS,
  runScore,
  runSenda,
  sendaChronicle,
  type CronicaSenda,
  type RunState,
} from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

/** Una senda terminada jugada por un jugador automático (determinista). */
function politicaDe(nombre: keyof typeof POLITICAS) {
  const p = POLITICAS[nombre];
  if (!p) throw new Error(`sin política ${nombre}`);
  return p;
}

function jugada(seed: number, politica: keyof typeof POLITICAS = "cauto"): RunState {
  const s = runSenda(ctx, { seed, companyId: "guardia", politica: politicaDe(politica) });
  if (!s.run) throw new Error("sin senda");
  return s.run;
}

describe("TC-1105 crónica de la senda desde el núcleo", () => {
  it("TC-1105 resume la senda: compañía, resultado, puntos y una parada por parada visitada", () => {
    const run = jugada(7);
    const c = sendaChronicle(ctx, run);
    expect(c.version).toBe(1);
    expect(c.compania.id).toBe("guardia");
    expect(c.compania.nombre).toBe("La Guardia");
    expect(c.seed).toBe(run.seed);
    expect(c.resultado).toBe(run.resultado);
    expect(c.puntos).toBe(runScore(ctx, run).total);
    expect(c.paradas.length).toBe(run.cronica.filter((e) => e.tipo === "paradaVisitada").length);
    // Cada batalla resuelta aparece con su rival y su resultado.
    const batallas = c.paradas.flatMap((p) => p.hechos.filter((h) => h.k === "batalla"));
    expect(batallas.length).toBe(run.cronica.filter((e) => e.tipo === "batallaResuelta").length);
    for (const b of batallas) if (b.k === "batalla") expect(b.rival).not.toBe("");
    evidence("TC-1105", "cronica-seed-7.json", c);
  });

  it("TC-1105 las unidades son todas las que pasaron por la compañía, con nombre y unidad de catálogo", () => {
    const run = jugada(11, "codicioso");
    const c = sendaChronicle(ctx, run);
    const keys = new Set([...run.compania, ...run.muertas].map((u) => u.key));
    expect(new Set(c.unidades.map((u) => u.key))).toEqual(keys);
    for (const u of c.unidades) {
      expect(ctx.catalog.units[u.unitId]).toBeDefined();
      expect(u.nombre).not.toBe("");
    }
    // Los hechos que citan una unidad citan una que existe.
    for (const p of c.paradas)
      for (const h of p.hechos)
        if ("unidad" in h && h.unidad !== null) expect(keys.has(h.unidad)).toBe(true);
  });

  it("TC-1105 decisiones con nombre: compras, botín, opciones y campamento no llevan ids internos", () => {
    const textos: string[] = [];
    for (const seed of [3, 7, 11, 19, 23]) {
      const c = sendaChronicle(ctx, jugada(seed, "codicioso"));
      for (const p of c.paradas)
        for (const h of p.hechos)
          if (h.k === "compra" || h.k === "botin" || h.k === "opcion" || h.k === "campamento")
            textos.push(h.texto);
    }
    expect(textos.length).toBeGreaterThan(0);
    for (const t of textos) {
      expect(t).not.toMatch(/^(reliquia|ensenanza|recluta)\./);
      expect(t).not.toBe("");
    }
  });

  it("TC-1105 el desglose de la puntuación es el de runScore", () => {
    const run = jugada(7);
    const c: CronicaSenda = sendaChronicle(ctx, run);
    const s = runScore(ctx, run);
    expect(c.puntuacion.map((l) => [l.concepto, l.cantidad, l.puntos])).toEqual(
      s.lineas.map((l) => [l.concepto, l.cantidad + 0, l.puntos + 0]),
    );
    expect(c.multiplicador).toBe(s.multiplicador);
  });

  it("TC-1105 [error] una senda en curso no tiene crónica que compartir", () => {
    const run = jugada(7);
    expect(() => sendaChronicle(ctx, { ...run, resultado: "en_curso" })).toThrow(/en curso/);
  });
});
