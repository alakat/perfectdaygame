/**
 * Informe completo de R2 (BRIEF-S §5, S2-04; ESP-010 §8.1; DEC-082). TC-757 (feliz): los 34 indicadores numerados en
 * los dos modos, con el objetivo de cada modo, los de combate sacados de las métricas por asalto, el 27, el 32 y el 34,
 * y los datos vigilados de R2. TC-758 (alternativo): un grupo sin sendas ganadas da «sin datos» en los indicadores
 * «por senda ganada», no 0. Resúmenes construidos a mano (los números son de prueba). REQ-082.
 */
import { describe, expect, it } from "vitest";
import {
  INDICADORES,
  construirInforme,
  informeMarkdown,
  type BatallaResumida,
  type MetricasAsalto,
  type ResumenSenda,
} from "../src";
import { batalla, fabricaResumen } from "./bots-datos";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const resumen = fabricaResumen(ctx);
const noct = ctx.config.desbloqueos.find(
  (d) => d.hito.kind === "victoria" && d.hito.batallasConLuz !== undefined,
)?.id as string;

/** Métricas de un asalto: por defecto, 3 propias contra 3 rivales de igual coste, sin bajas. */
const asalto = (o: Partial<MetricasAsalto> = {}): MetricasAsalto => ({
  propias: 3,
  rivales: 3,
  costePropio: 60,
  costeRival: 60,
  bajas: 0,
  golpesBajas: 0,
  bajasUnGolpe: 0,
  golpesBajasPropias: [],
  primeraBaja: null,
  primeraBajaSentencia: false,
  muertesSentencia: 0,
  ...o,
});
const conMetricas = (
  metricas: readonly MetricasAsalto[],
  o: Partial<BatallaResumida> = {},
): BatallaResumida => batalla("dia", { metricas, asaltos: metricas.length, ...o });

// «cauto»: tres batallas del acto 1 y una del acto 2.
// B1 (ganada): 4 rivales contra 3 (superioridad), coste 90/60; 2 bajas rivales: una de un golpe, otra de tres; la
// primera baja es rival. B2 (ganada, dos asaltos): 3 y 5 rivales contra 3 y 4; coste 60+100 / 60+80; una baja
// propia de 2 golpes (primera baja, propia). B3 (perdida, acto 1): 3 contra 3; una baja propia por Sentencia (primera)
// y una rival de un golpe; lleva Sentencia. B4 (ganada, acto 2): 6 rivales contra 3, coste 120/60, sin bajas.
const B1 = conMetricas([
  asalto({
    rivales: 4,
    costeRival: 90,
    bajas: 2,
    golpesBajas: 4,
    bajasUnGolpe: 1,
    primeraBaja: "B",
  }),
]);
const B2 = conMetricas([
  asalto(),
  asalto({
    rivales: 5,
    propias: 4,
    costeRival: 100,
    costePropio: 80,
    bajas: 1,
    golpesBajas: 2,
    primeraBaja: "A",
  }),
]);
const B3 = conMetricas(
  [
    asalto({
      bajas: 2,
      golpesBajas: 2,
      bajasUnGolpe: 2,
      primeraBaja: "A",
      primeraBajaSentencia: true,
      muertesSentencia: 1,
    }),
  ],
  { ganada: false, conSentencia: true },
);
const B4 = conMetricas([asalto({ rivales: 6, costeRival: 120 })], { acto: 2 });

const cauto: ResumenSenda[] = [
  resumen({ seed: 1, batallas: [B1, B2] }),
  resumen({
    seed: 2,
    resultado: "derrota",
    paradaPerdida: "a1e3p0",
    numeroParada: 3,
    batallas: [B3],
    muertesDetalle: [
      { unidad: "u1", paradaId: "a1e3p0", numeroParada: 3, causa: "muertePermanente" },
      { unidad: "u2", paradaId: "a1e3p0", numeroParada: 3, causa: "muertePermanente" },
    ],
  }),
  resumen({ seed: 3, batallas: [B4] }),
];
// «ancho» 2 de 2 (100 %), «alto» 1 de 2 (50 %): 50 puntos. «nocturno»: 2 ganadas, 1 con el hito.
const otras: ResumenSenda[] = [
  resumen({ politica: "ancho", seed: 1 }),
  resumen({ politica: "ancho", seed: 2 }),
  resumen({ politica: "alto", seed: 1 }),
  resumen({ politica: "alto", seed: 2, resultado: "derrota" }),
  resumen({ politica: "nocturno", seed: 1, desbloqueos: [noct] }),
  resumen({ politica: "nocturno", seed: 2 }),
];

describe("TC-757 informe completo con los 34 indicadores", () => {
  it("TC-757 los 34 indicadores (y el 35 de DEC-083) numerados en cada modo; en R2 se miden todos salvo el 33", () => {
    for (const modo of ["permanente", "clasico"] as const) {
      const inf = construirInforme(
        [...cauto, ...otras].map((x) => ({ ...x, modo })),
        { ronda: 2, fecha: "2026-11-21", config: ctx.config, modo },
      );
      expect(inf.tablaFinal.map((f) => f.numero)).toEqual(INDICADORES.map((d) => d.numero));
      expect(inf.tablaFinal).toHaveLength(35);
      expect(inf.tablaFinal.filter((f) => !f.medido).map((f) => f.numero)).toEqual([33]);
      expect(inf.tablaFinal[32]).toMatchObject({ texto: "no medido en R2", cumple: null });
      const md = informeMarkdown(inf);
      const tabla = md.split("## 12. Tabla final")[1]?.split("## 13.")[0] ?? "";
      expect(tabla.split("\n").filter((l) => /^\| \d+ \| /.test(l))).toHaveLength(35);
      expect(md).not.toMatch(/NaN|Infinity|undefined/);
      evidence("TC-757", `informe-${modo}.md`, md);
    }
  });

  it("TC-757 los indicadores de combate, el 27, el 32 y el 34 salen de las métricas; y los vigilados de R2", () => {
    const inf = construirInforme([...cauto, ...otras], {
      ronda: 2,
      fecha: "2026-11-21",
      config: ctx.config,
    });
    const fila = (n: number) => inf.tablaFinal.find((f) => f.numero === n);
    // 10: asaltos del acto 1 con 4, 3, 5 y 3 rivales (3,75); del acto 2, 6; sin acto 3.
    expect(fila(10)).toMatchObject({ valores: [3.75, 6, null], cumple: false });
    // 11: superioridad en B1, B2 (5 contra 4) y B4: 3 de 4.
    expect(fila(11)).toMatchObject({ valor: 75, cumple: false });
    // 12: 1,5; 160/140 (1,14); 1; 2 → media 1,41.
    expect(fila(12)).toMatchObject({ valor: 1.41, cumple: false });
    // 15: 8 golpes en 5 bajas (1,6); 16: 3 de 5 de un golpe (60 %).
    expect(fila(15)).toMatchObject({ valor: 1.6, cumple: false });
    expect(fila(16)).toMatchObject({ valor: 60, cumple: false });
    // 17: B1 (rival primero, gana), B2 (propia primero, gana: no), B3 (propia primero, pierde): 2 de 3.
    expect(fila(17)).toMatchObject({ valor: 66.7, cumple: false });
    expect(fila(27)).toMatchObject({ valor: 50, cumple: false });
    // 32 sin duelos: sin datos.
    expect(fila(32)).toMatchObject({ valores: [null, null], texto: "sin datos" });
    expect(fila(34)).toMatchObject({ valor: 50, cumple: false });
    const dato = (prefijo: string) => inf.vigilados.find((d) => d.nombre.startsWith(prefijo));
    // Sentencia: 1 de 4 batallas con portadora (25 %), 1 de 2 muertes (50 %), 1 de 1 derrota (100 %).
    expect(dato("Batallas con alguna portadora")).toMatchObject({ valor: 25, cumple: false });
    expect(dato("Muertes por «Sentencia»")).toMatchObject({ valor: 50, cumple: false });
    expect(dato("Batallas perdidas en las que")).toMatchObject({ valor: 100, cumple: false });
    // Reparto de plantillas: todas las batallas usan la plantilla de prueba de bots-datos, que no está en los datos.
    expect(dato("Reparto de plantillas")).toMatchObject({ cumple: false });
    for (const p of [
      "Malos encuentros",
      "Opción de botín",
      "Batallas atascadas",
      "Días perfectos",
    ]) {
      expect(dato(p), p).toBeDefined();
    }
    evidence("TC-757", "indicadores-r2.json", {
      tablaFinal: inf.tablaFinal,
      vigilados: inf.vigilados,
    });
  });
});

describe("TC-758 grupo sin sendas ganadas", () => {
  it("TC-758 [alternativo] sin sendas ganadas, los indicadores «por senda ganada» salen «sin datos», no 0", () => {
    const perdidas = [...cauto, ...otras].map((x) => ({
      ...x,
      resultado: "derrota" as const,
      paradaPerdida: "a1e3p0",
      numeroParada: 3,
    }));
    const inf = construirInforme(perdidas, { ronda: 2, fecha: "2026-11-21", config: ctx.config });
    const fila = (n: number) => inf.tablaFinal.find((f) => f.numero === n);
    for (const n of [8, 9, 20, 23, 24, 26, 28, 30, 34]) {
      expect(fila(n), String(n)).toMatchObject({ valor: null, texto: "sin datos", cumple: false });
    }
    // Las de todas las sendas sí tienen valor: 0 % de ganadas y la parada de la derrota.
    expect(fila(1)).toMatchObject({ valor: 0, cumple: false });
    expect(fila(27)).toMatchObject({ valor: 0 });
    expect(fila(7)).toMatchObject({ valor: 3 });
    const md = informeMarkdown(inf);
    expect(md).toContain("sin datos");
    expect(md).not.toMatch(/NaN|Infinity|undefined/);
    evidence("TC-758", "sin-ganadas.json", inf.tablaFinal);
  });
});
