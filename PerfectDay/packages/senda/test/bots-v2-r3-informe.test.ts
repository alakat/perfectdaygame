/**
 * Informe de R3 del carril S (BRIEF-S §6; ESP-010 §8.1; DEC-083). TC-807 (feliz): indicador 35, golpes por baja
 * propia (mediana) y bajas propias de un solo golpe, en los dos modos y con las métricas por asalto. TC-802 (feliz):
 * indicador 33, efecto de cada ascensión (1 a 7) frente a la anterior, con «cauto» y las compañías iniciales (S3-02).
 * Resúmenes y eventos construidos a mano (los números son de prueba). REQ-082.
 */
import type { DomainEvent } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import {
  INDICADORES,
  construirInforme,
  informeMarkdown,
  metricasDeCombate,
  type MetricasAsalto,
  type ResumenSenda,
} from "../src";
import { strike } from "./helpers";
import { batalla, fabricaResumen } from "./bots-datos";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const resumen = fabricaResumen(ctx);
const SENTENCIA = ctx.config.rivales.sentencia.spellId;

const golpe = (a: string, d: string): DomainEvent =>
  ({ ...(strike(a, d) as object), damage: 50 }) as unknown as DomainEvent;
const muere = (id: string): DomainEvent =>
  ({ type: "UnitDied", unitId: id }) as unknown as DomainEvent;

/** Métricas de un asalto con las bajas propias dadas (golpes de cada una). */
const asalto = (golpesBajasPropias: readonly number[]): MetricasAsalto => ({
  propias: 3,
  rivales: 3,
  costePropio: 60,
  costeRival: 60,
  bajas: golpesBajasPropias.length,
  golpesBajas: golpesBajasPropias.reduce((s, x) => s + x, 0),
  bajasUnGolpe: golpesBajasPropias.filter((x) => x === 1).length,
  golpesBajasPropias,
  primeraBaja: golpesBajasPropias.length > 0 ? "A" : null,
  primeraBajaSentencia: false,
  muertesSentencia: 0,
});
const senda = (seed: number, ...asaltos: (readonly number[])[]): ResumenSenda =>
  resumen({
    seed,
    batallas: [batalla("dia", { metricas: asaltos.map(asalto), asaltos: asaltos.length })],
  });

describe("TC-807 indicador 35: golpes por baja propia y bajas propias de un solo golpe", () => {
  it("TC-807 metricasDeCombate anota los golpes de cada baja propia, en orden, y no las rivales", () => {
    const eventos = [
      golpe("B1", "A1"),
      muere("A1"),
      golpe("A2", "B1"),
      muere("B1"),
      golpe("B2", "A2"),
      golpe("B2", "A2"),
      golpe("B3", "A2"),
      muere("A2"),
    ];
    const m = metricasDeCombate(eventos, new Set(["A1", "A2", "A3"]), SENTENCIA);
    expect(m.golpesBajasPropias).toEqual([1, 3]);
    expect(m.bajas).toBe(3);
    evidence("TC-807", "metricas.json", { eventos, metricas: m });
  });

  it("TC-807 la fila 35 da la mediana y el % de un golpe, con el mismo objetivo en los dos modos", () => {
    expect(INDICADORES.map((d) => d.numero)).toEqual(Array.from({ length: 35 }, (_, i) => i + 1));
    // Bajas propias de 1, 3, 2 y 1 golpes: mediana 1,5; 2 de 4 de un golpe (50 %): no cumple.
    const flojas = [senda(1, [1, 3]), senda(2, [2], [1])];
    // Bajas propias de 2, 3 y 2 golpes: mediana 2; ninguna de un golpe: cumple.
    const duras = [senda(1, [2, 3]), senda(2, [2])];
    const salida: Record<string, unknown> = {};
    for (const modo of ["permanente", "clasico"] as const) {
      const fila = (rs: readonly ResumenSenda[]) =>
        construirInforme(
          rs.map((x) => ({ ...x, modo })),
          { ronda: 3, fecha: "2026-11-21", config: ctx.config, modo },
        ).tablaFinal.find((f) => f.numero === 35);
      expect(fila(flojas)).toMatchObject({
        objetivo: "2 o más; 35 % como máximo",
        valores: [1.5, 50],
        cumple: false,
        medido: true,
      });
      expect(fila(duras)).toMatchObject({ valores: [2, 0], cumple: true });
      salida[modo] = { flojas: fila(flojas), duras: fila(duras) };
    }
    const inf = construirInforme(flojas, { ronda: 3, fecha: "2026-11-21", config: ctx.config });
    expect(inf.tablaFinal).toHaveLength(35);
    const md = informeMarkdown(inf);
    expect(md).toMatch(/^\| 35 \| Golpes por baja propia/m);
    expect(md).not.toMatch(/NaN|Infinity|undefined/);
    evidence("TC-807", "fila-35.json", salida);
  });

  it("TC-807 sin bajas propias, la fila 35 sale «sin datos»", () => {
    const inf = construirInforme([senda(1, [])], {
      ronda: 3,
      fecha: "2026-11-21",
      config: ctx.config,
    });
    expect(inf.tablaFinal.find((f) => f.numero === 35)).toMatchObject({
      valores: [null, null],
      texto: "sin datos",
      cumple: false,
    });
  });
});

describe("TC-802 indicador 33: efecto de cada ascensión", () => {
  it("TC-802 la fila 33 da, por ascensión de 1 a 7, la diferencia de sendas ganadas por «cauto» frente a la anterior", () => {
    const iniciales = ctx.config.companias
      .filter((c) => c.desbloqueo === undefined)
      .map((c) => c.id);
    const niveles = ctx.config.ascensiones.map((a) => a.nivel).sort((a, b) => a - b);
    expect(niveles).toEqual([1, 2, 3, 4, 5, 6, 7]);
    // Ganadas de 20 sendas por compañía inicial: 10, 9, 8, 7, 6, 5, 4 y 2 → 50 %, 45 %, … 20 % y 10 %.
    const ganadas = [10, 9, 8, 7, 6, 5, 4, 2];
    const rs: ResumenSenda[] = [];
    for (const [ascension, n] of ganadas.entries()) {
      for (const companyId of iniciales) {
        for (let seed = 1; seed <= 20; seed++) {
          rs.push(
            resumen({
              companyId,
              ascension,
              seed,
              ...(seed <= n
                ? {}
                : { resultado: "derrota", paradaPerdida: "a1e1p0", numeroParada: 1 }),
            }),
          );
        }
      }
    }
    // Una compañía desbloqueable en la ascensión 1 no cuenta (el 33 se mide con las iniciales).
    rs.push(resumen({ companyId: "errantes", ascension: 1, seed: 1 }));
    const inf = construirInforme(rs, { ronda: 3, fecha: "2026-11-21", config: ctx.config });
    const fila = inf.tablaFinal.find((f) => f.numero === 33);
    expect(fila).toMatchObject({
      objetivo: "De −2 a −8 puntos cada una",
      valores: [-5, -5, -5, -5, -5, -5, -10],
      cumple: false,
      medido: true,
    });
    expect(fila?.texto).toBe("−5 / −5 / −5 / −5 / −5 / −5 / −10 puntos".replaceAll("−", "-"));
    const md = informeMarkdown(inf);
    expect(md).toContain("Frente a la anterior");
    expect(md).not.toMatch(/NaN|Infinity|undefined/);
    evidence("TC-802", "fila-33.json", fila);
    evidence("TC-802", "informe-r3.md", md);
  });

  it("TC-802 con una ascensión sin sendas, su efecto sale «—» y la fila no cumple", () => {
    const rs = [0, 1, 2].flatMap((ascension) =>
      ["guardia", "cazadores", "circulo"].map((companyId) => resumen({ companyId, ascension })),
    );
    const fila = construirInforme(rs, {
      ronda: 3,
      fecha: "2026-11-21",
      config: ctx.config,
    }).tablaFinal.find((f) => f.numero === 33);
    expect(fila?.valores).toEqual([0, 0, null, null, null, null, null]);
    expect(fila?.cumple).toBe(false);
  });
});
