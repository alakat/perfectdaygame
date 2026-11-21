/**
 * «Sentencia» (ESP-012 §4.4, regla 11; ESP-010 §4.3, «Reglas de Sentencia»): TC-693 (reparto, tope, aviso y
 * variante de unidad) y TC-694 [alternativo] (probabilidades y tope a 0, o sin AM suficiente: nunca sale).
 */
import { describe, expect, it } from "vitest";
import { PM_PER_AM } from "@perfectday/rules-core";
import { battleSetup } from "../src/battle";
import { rivalCatalog, sentenceVariantId } from "../src/catalog";
import { generateRival, templateType } from "../src/rival";
import type { Parada, RivalPendiente, RunState, SendaCtx } from "../src/types";
import { enFase, newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = sendaCtx();
const SEMILLAS = 2000;
const combate = (run: RunState): Parada[] =>
  Object.values(run.paradas)
    .filter((p) => p.tipo === "batalla" || p.tipo === "elite" || p.tipo === "jefe")
    .sort((a, b) => a.id.localeCompare(b.id));
const portadoras = (r: RivalPendiente) =>
  r.asaltos.flatMap((a) => a.units).filter((u) => u.sentencia);

function recorrer(c: SendaCtx, f: (parada: Parada, r: RivalPendiente) => void) {
  for (let seed = 1; seed <= SEMILLAS; seed++) {
    const run = newRun(c, seed);
    for (const parada of combate(run)) f(parada, generateRival(c, run, parada, 1));
  }
}

describe("TC-693 Sentencia", () => {
  it("TC-693 en 2 000 semillas: nunca más portadoras que el tope, solo donde se permite, con AM suficiente y con su aviso", () => {
    const st = base.config.rivales.sentencia;
    const cat = rivalCatalog(base);
    const coste = cat.spells[st.spellId]?.pmCost ?? Infinity;
    const cuenta: Record<string, { paradas: number; conSentencia: number }> = {};
    recorrer(base, (parada, r) => {
      const tipo = templateType(base.config, parada);
      const n = portadoras(r).length;
      const fila = (cuenta[tipo] ??= { paradas: 0, conSentencia: 0 });
      fila.paradas++;
      if (n > 0) fila.conSentencia++;
      expect(n).toBeLessThanOrEqual(tipo === "jefeFinal" ? st.maxJefeFinal : st.maxPorBatalla);
      if (n > 0) {
        if (tipo === "elite" || tipo === "jefe")
          expect(parada.acto).toBeGreaterThanOrEqual(st.actoMinElite);
        if (tipo === "batalla") {
          expect(parada.acto).toBeGreaterThanOrEqual(st.actoMinBatalla);
          expect(st.plantillasBatalla).toContain(r.plantillaId);
        }
        expect(r.avisos[0]).toBe("sentencia");
      } else {
        expect(r.avisos).not.toContain("sentencia");
      }
      for (const u of portadoras(r)) {
        expect(
          Math.round((cat.units[u.unitId]?.baseAttrs.AM ?? 0) * PM_PER_AM),
        ).toBeGreaterThanOrEqual(coste);
      }
      // En el jefe final siempre, si alguna unidad puede lanzarla.
      if (tipo === "jefeFinal") {
        const puede = r.asaltos
          .flatMap((a) => a.units)
          .some((u) => Math.round((cat.units[u.unitId]?.baseAttrs.AM ?? 0) * PM_PER_AM) >= coste);
        if (puede) expect(n).toBeGreaterThan(0);
      }
    });
    expect(cuenta.jefeFinal?.conSentencia).toBeGreaterThan(0);
    expect(cuenta.elite?.conSentencia).toBeGreaterThan(0);
    evidence("TC-693", "reparto.json", cuenta);
  }, 120_000);

  it("TC-693 en la batalla la portadora usa la variante con el hechizo y las demás no", () => {
    const run = clone(enFase(base, "batalla", { seed: 3 }));
    const st = base.config.rivales.sentencia;
    const units = run.pendiente.rival.asaltos[0].units;
    units[0] = { unitId: "unit.rival_hechicero", rank: 1, sentencia: true };
    const s = battleSetup(base, run as RunState);
    const b = s.armies[1]?.units ?? [];
    const vid = sentenceVariantId("unit.rival_hechicero");
    expect(b[0]?.unitId).toBe(vid);
    expect(s.catalog.units[vid]?.actions).toContain(st.spellId);
    expect(s.catalog.units[vid]?.actions.slice(0, -1)).toEqual(
      rivalCatalog(base).units["unit.rival_hechicero"]?.actions,
    );
    for (const u of b.slice(1)) {
      expect(s.catalog.units[u.unitId]?.actions).not.toContain(st.spellId);
    }
    evidence("TC-693", "variante.json", {
      portadora: b[0],
      acciones: s.catalog.units[vid]?.actions,
    });
  });
});

describe("TC-694 [alternativo] Sentencia que no sale", () => {
  it("TC-694 [alternativo] con las probabilidades y el tope del jefe final a 0 no sale nunca", () => {
    const c = withConfig(base, (x) => {
      x.rivales.sentencia.probElite = 0;
      x.rivales.sentencia.probBatalla = 0;
      x.rivales.sentencia.maxJefeFinal = 0;
    });
    let paradas = 0;
    recorrer(c, (_p, r) => {
      paradas++;
      expect(portadoras(r)).toEqual([]);
      expect(r.avisos).not.toContain("sentencia");
    });
    evidence("TC-694", "nunca.json", { paradas });
  }, 120_000);

  it("TC-694 [alternativo] sin ninguna unidad con AM suficiente no hay portadoras ni en el jefe final", () => {
    const c = withConfig(base, (x) => {
      x.rivales.catalogo.spells[x.rivales.sentencia.spellId].pmCost = 1000;
    });
    for (let seed = 1; seed <= 100; seed++) {
      const run = newRun(c, seed);
      for (const parada of combate(run))
        expect(portadoras(generateRival(c, run, parada, 1))).toEqual([]);
    }
  });
});
