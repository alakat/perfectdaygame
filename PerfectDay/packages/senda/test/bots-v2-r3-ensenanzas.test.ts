/**
 * Enseñanzas de rival en el carril S (BRIEF-S §6, S3-04; ESP-012 §9, paso 8; ESP-010 §4.9). TC-804 (feliz): (a)
 * duelos de cada candidata frente a las enseñanzas base de su tipo, con La Guardia, y veredicto de la lista final;
 * (b) las políticas valoran una enseñanza de rival como una enseñanza de su tipo (sin su recargo). TC-805 (feliz):
 * (c) métrica de veces ofrecida y elegida por pieza y ventaja de las sendas con alguna, en el resumen y en el informe.
 * No comprueba ningún indicador (ESP-012 §8.1). REQ-082.
 */
import { describe, expect, it } from "vitest";
import {
  POLITICAS,
  construirInforme,
  dueloDeEnsenanza,
  duelosDeEnsenanzas,
  metricasEnsenanzasDeRival,
  primeraBatallaDeLaGuardia,
  resumirSenda,
  runSenda,
  valorDeArticulo,
  veredictoEnsenables,
  type ResumenSenda,
} from "../src";
import { fabricaResumen } from "./bots-datos";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const resumen = fabricaResumen(ctx);
const ENS = ctx.config.rivales.ensenables;

describe("TC-804 duelos de enseñanzas de rival y valor en las políticas", () => {
  it("TC-804 (a) cada candidata y cada enseñanza base de su tipo se rejuegan en la primera élite o jefe de La Guardia; el veredicto compara con la más floja y la más fuerte", () => {
    const run = primeraBatallaDeLaGuardia(ctx, 1);
    expect(run?.fase).toBe("batalla");
    if (!run) return;
    // El duelo no cambia la senda de entrada y da un resultado coherente.
    const antes = JSON.stringify(run);
    const soldado = run.compania.find((u) => u.unitId === "unit.soldier");
    const r = dueloDeEnsenanza(ctx, run, soldado?.key ?? "", {
      tipo: "arma",
      id: ENS[0]?.id ?? "",
    });
    expect(JSON.stringify(run)).toBe(antes);
    expect(r?.pvRestante).toBeGreaterThanOrEqual(0);
    expect(r?.pvRestante).toBeLessThanOrEqual(1);
    expect(dueloDeEnsenanza(ctx, run, "no-existe", { tipo: "arma", id: "x" })).toBeNull();
    // 40 semillas en la batería; PD_DUELOS_SEMILLAS da más para medir la lista final (S3-04 (a)).
    const n = Number(process.env.PD_DUELOS_SEMILLAS ?? "40");
    const semillas = Array.from({ length: n }, (_, i) => i + 1);
    const tabla = duelosDeEnsenanzas(ctx, semillas);
    // Todas las candidatas y, por tipo, las del catálogo que su unidad no lleva.
    expect(
      tabla
        .filter((x) => x.deRival)
        .map((x) => x.id)
        .sort(),
    ).toEqual(ENS.map((e) => e.id).sort());
    for (const tipo of ["arma", "hechizo", "apoyo"] as const)
      expect(
        tabla.some((x) => !x.deRival && x.tipo === tipo),
        tipo,
      ).toBe(true);
    for (const x of tabla) {
      // Una partida por semilla en la que la senda llega a una élite o jefe con la unidad del duelo viva.
      expect(x.partidas).toBeGreaterThan(0);
      expect(x.partidas).toBeLessThanOrEqual(semillas.length);
      expect(x.ganadas).toBeLessThanOrEqual(x.partidas);
      expect(x.puntos).toBeGreaterThanOrEqual(0);
      expect(x.puntos).toBeLessThanOrEqual(100);
    }
    const veredicto = veredictoEnsenables(tabla);
    expect(veredicto).toHaveLength(ENS.length);
    for (const v of veredicto) expect(v.entra).toBe(v.puntos >= v.min && v.puntos <= v.max);
    evidence("TC-804", "duelos.json", { semillas: semillas.length, tabla, veredicto });
  }, 400_000);

  it("TC-804 (b) una enseñanza de rival vale lo que una enseñanza de su tipo: su precio sin el recargo", () => {
    const run = primeraBatallaDeLaGuardia(ctx, 1);
    if (!run) throw new Error("sin senda");
    const e = ENS[0];
    if (!e) throw new Error("sin enseñables");
    const precioTipo = ctx.config.mercado.ensenanzas[e.tipo];
    const deRival = {
      tipo: "ensenanza" as const,
      coste: { provisiones: precioTipo + e.recargo },
      ensenanza: { tipo: e.tipo, id: e.id },
    };
    const base = {
      tipo: "ensenanza" as const,
      coste: { provisiones: precioTipo },
      ensenanza: { tipo: e.tipo, id: "weapon.blade" },
    };
    expect(valorDeArticulo(ctx, run, deRival as never)).toBe(
      valorDeArticulo(ctx, run, base as never),
    );
    // Otro artículo vale su precio.
    expect(
      valorDeArticulo(ctx, run, {
        tipo: "recluta",
        coste: { provisiones: 33 },
        ensenanza: null,
      } as never),
    ).toBe(33);
    evidence("TC-804", "valor.json", { precioTipo, recargo: e.recargo });
  });
});

describe("TC-805 métrica de enseñanzas de rival", () => {
  it("TC-805 runSenda y resumirSenda anotan ofrecidas y elegidas por pieza en sendas reales", () => {
    const codicioso = POLITICAS.codicioso;
    if (!codicioso) throw new Error("sin codicioso");
    const total = { ofrecidas: 0, elegidas: 0 };
    for (let seed = 1; seed <= 6; seed++) {
      const res = runSenda(ctx, { seed, companyId: "guardia", politica: codicioso });
      const rs = resumirSenda(ctx, { politica: "codicioso", companyId: "guardia", seed }, res);
      expect(rs.ensenanzasDeRival.ofrecidas).toEqual(res.ofertasDeRival);
      for (const id of [
        ...Object.keys(rs.ensenanzasDeRival.ofrecidas),
        ...Object.keys(rs.ensenanzasDeRival.elegidas),
      ])
        expect(
          ENS.some((e) => e.id === id),
          id,
        ).toBe(true);
      total.ofrecidas += Object.values(rs.ensenanzasDeRival.ofrecidas).reduce((a, b) => a + b, 0);
      total.elegidas += Object.values(rs.ensenanzasDeRival.elegidas).reduce((a, b) => a + b, 0);
    }
    evidence("TC-805", "sendas.json", total);
  }, 120_000);

  it("TC-805 uso por pieza, ventaja de las sendas con alguna y los dos datos vigilados del informe", () => {
    const [a, b] = ENS;
    if (!a || !b) throw new Error("sin enseñables");
    // «cauto»: 4 sendas; a: ofrecida 4, elegida 1 (25 %); b: ofrecida 2, elegida 2 (100 %).
    // Con alguna elegida: sendas 1 y 2 (ganadas las dos, 100 %); sin: 3 y 4 (una ganada, 50 %): 50 puntos.
    const rs: ResumenSenda[] = [
      resumen({
        seed: 1,
        ensenanzasDeRival: { ofrecidas: { [a.id]: 1, [b.id]: 1 }, elegidas: { [a.id]: 1 } },
      }),
      resumen({
        seed: 2,
        ensenanzasDeRival: { ofrecidas: { [a.id]: 1, [b.id]: 1 }, elegidas: { [b.id]: 2 } },
      }),
      resumen({ seed: 3, ensenanzasDeRival: { ofrecidas: { [a.id]: 1 }, elegidas: {} } }),
      resumen({
        seed: 4,
        resultado: "derrota",
        paradaPerdida: "a1e1p0",
        numeroParada: 1,
        ensenanzasDeRival: { ofrecidas: { [a.id]: 1 }, elegidas: {} },
      }),
    ];
    const m = metricasEnsenanzasDeRival(rs, ctx.config);
    expect(m.porPieza.find((x) => x.id === a.id)).toMatchObject({
      ofrecidas: 4,
      elegidas: 1,
      pct: 25,
    });
    expect(m.porPieza.find((x) => x.id === b.id)).toMatchObject({
      ofrecidas: 2,
      elegidas: 2,
      pct: 100,
    });
    expect(m.porPieza.find((x) => x.id === ENS[2]?.id)).toMatchObject({ ofrecidas: 0, pct: null });
    expect(m).toMatchObject({ ganadasCon: 100, ganadasSin: 50, ventaja: 50 });
    const inf = construirInforme(rs, { ronda: 3, fecha: "2026-11-21", config: ctx.config });
    const dato = (p: string) => inf.vigilados.find((d) => d.nombre.startsWith(p));
    expect(dato("Enseñanzas de rival: elegidas")).toMatchObject({ valor: 100, cumple: false });
    expect(dato("Ventaja de las sendas con alguna enseñanza de rival")).toMatchObject({
      valor: 50,
      cumple: false,
    });
    // Sin ofertas: sin datos.
    const vacio = metricasEnsenanzasDeRival([resumen({})], ctx.config);
    expect(vacio).toMatchObject({ ganadasCon: null, ventaja: null });
    evidence("TC-805", "metricas.json", { m, vigilados: inf.vigilados.slice(-2) });
  });
});
