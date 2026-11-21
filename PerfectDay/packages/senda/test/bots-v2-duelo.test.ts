/**
 * TC-756 (feliz): duelo de luz de R2 (BRIEF-S §5, S2-03; ESP-010 §8.1, indicador 32): se juega en élites y jefes (no
 * en batallas normales ni entre asaltos), día frente a noche, y con el crepúsculo para las compañías crepusculares; la
 * ventaja se da en puntos de victorias y como cociente de derrotas. REQ-082, DEC-071.
 */
import { describe, expect, it } from "vitest";
import {
  construirInforme,
  hayDuelo,
  informeMarkdown,
  lucesDelDuelo,
  metricasDuelo,
  type DueloResumido,
  type RunState,
} from "../src";
import { fabricaResumen } from "./bots-datos";
import { act, newRun } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

const duelo = (
  propia: DueloResumido["propia"],
  porLuz: DueloResumido["porLuz"],
): DueloResumido => ({
  acto: 1,
  tipo: "elite",
  propia,
  porLuz,
});

/** Senda en la fase de batalla de una parada del tipo pedido (la primera elegible, cambiada de tipo). */
function enBatalla(tipo: "batalla" | "elite" | "jefe"): RunState {
  let run = newRun(ctx, 4, "guardia");
  const parada = Object.values(run.paradas).find((p) => p.acto === 1 && p.etapa === 1);
  if (!parada) throw new Error("sin parada");
  run = { ...run, paradas: { ...run.paradas, [parada.id]: { ...parada, tipo } } };
  run = act(ctx, run, { type: "elegirParada", paradaId: parada.id });
  return act(ctx, run, { type: "desplegar", unidades: run.compania.map((u) => u.key) });
}

describe("TC-756 duelo de luz en élites y jefes", () => {
  it("TC-756 se juega en el primer asalto de élites y jefes, de día y de noche (y en el crepúsculo si es la luz propia)", () => {
    const elite = enBatalla("elite");
    const jefe = enBatalla("jefe");
    const normal = enBatalla("batalla");
    expect(hayDuelo(elite)).toBe(true);
    expect(hayDuelo(jefe)).toBe(true);
    expect(hayDuelo(normal)).toBe(false);
    const p = elite.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    expect(hayDuelo({ ...elite, pendiente: { ...p, asalto: 2 } })).toBe(false);
    expect(hayDuelo({ ...elite, fase: "mapa" })).toBe(false);
    expect(lucesDelDuelo("dia")).toEqual(["dia", "noche"]);
    expect(lucesDelDuelo("noche")).toEqual(["dia", "noche"]);
    expect(lucesDelDuelo("crepusculo")).toEqual(["dia", "noche", "crepusculo"]);
    evidence("TC-756", "cuando.json", {
      elite: hayDuelo(elite),
      jefe: hayDuelo(jefe),
      batalla: hayDuelo(normal),
    });
  });

  it("TC-756 ventaja en puntos de victorias y cociente de derrotas; crepusculares frente a la media de día y noche", () => {
    // Cuatro duelos día/noche: con la luz propia se ganan 3 de 4 y con la contraria 1 de 4 → 50 puntos; derrotas 3
    // con la contraria y 1 con la propia → cociente 3.
    const dn = [
      duelo("dia", { dia: true, noche: false }),
      duelo("dia", { dia: true, noche: true }),
      duelo("noche", { dia: false, noche: true }),
      duelo("noche", { dia: false, noche: false }),
    ];
    // Dos crepusculares: crepúsculo 2 de 2; día 1 de 2 y noche 0 de 2 (media 25 %) → 75 puntos.
    const cr = [
      duelo("crepusculo", { dia: true, noche: false, crepusculo: true }),
      duelo("crepusculo", { dia: false, noche: false, crepusculo: true }),
    ];
    const m = metricasDuelo([...dn, ...cr]);
    expect(m).toMatchObject({
      batallas: 4,
      pctPropia: 75,
      pctContraria: 25,
      ventaja: 50,
      cocienteDerrotas: 3,
    });
    expect(m.crepusculares).toEqual({
      batallas: 2,
      pctCrepusculo: 100,
      pctDiaNoche: 25,
      ventaja: 75,
      cocienteDerrotas: null,
    });
    // Sin duelos, todo «sin datos» (null), sin dividir por cero.
    expect(metricasDuelo([])).toMatchObject({ batallas: 0, ventaja: null, cocienteDerrotas: null });
    // El informe de R2 da la tabla del duelo con las dos ventajas.
    const resumen = fabricaResumen(ctx);
    const informe = construirInforme([resumen({ duelos: [...dn, ...cr] })], {
      ronda: 2,
      fecha: "2026-11-21",
      config: ctx.config,
    });
    expect(informe.grupos[0]?.duelo).toEqual(m);
    const md = informeMarkdown(informe);
    expect(md).toContain("### Duelo de luz");
    expect(md).toContain("élite y de cada jefe");
    expect(md).toContain(
      "| cauto | guardia | 4 | 75 % | 25 % | 50 | 3 | 2 | 100 % | 25 % | 75 | — |",
    );
    expect(md).not.toMatch(/NaN|Infinity|undefined/);
    evidence("TC-756", "ventaja.json", { metricas: m, grupo: informe.grupos[0]?.duelo });
  });
});
