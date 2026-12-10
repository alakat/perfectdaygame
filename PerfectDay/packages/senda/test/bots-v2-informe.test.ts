/**
 * TC-650 (feliz): métricas por senda del informe v2. TC-651 (feliz): métricas por batalla y participación.
 * TC-652 (feliz): forma del informe en los dos modos (35 filas: las 34 de ESP-010 §8.1 y la 35 de DEC-083) y determinismo. Tres sendas construidas a mano con
 * resultados de batalla fabricados (fakeOutcome) sobre una configuración de prueba (los números se fijan aquí, no
 * en senda.json). REQ-082, ESP-010 §8, BRIEF-S §4 (S1-03).
 */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  INDICADORES,
  POLITICAS,
  battleSetup,
  construirInforme,
  informeMarkdown,
  legalActions,
  lightAt,
  resolveBattle,
  resumirSenda,
  runSenda,
  type BatallaJugada,
  type Politica,
  type ResultadoSenda,
  type ResumenSenda,
  type RunAction,
  type RunState,
  type SendaCtx,
} from "../src";
import {
  act,
  fakeOutcome,
  lineal,
  newRun,
  resolverAscensos,
  toBattle,
  withConfig,
} from "./helpers";
import { evidence, sendaCtx } from "./support";

const base = sendaCtx();
/**
 * Un acto lineal (batalla, campamento, batalla, campamento y el jefe final: la regla del generador pone un mercado o un
 * campamento antes de la cuarta etapa) con números de prueba: 10 de experiencia por batalla
 * a cada participante, sin extras, el rango 2 a 20 de experiencia y el 3 inalcanzable; 10 UT por tramo; plazas a 10,
 * 20 y 30; provisiones de sobra.
 */
const ctx: SendaCtx = withConfig(lineal(base), (c) => {
  c.experiencia = {
    ...c.experiencia,
    porBatalla: 10,
    masValiosa: 0,
    elite: 0,
    jefe: 0,
    umbrales: { "2": 20, "3": 1000, "4": 2000, "5": 3000 },
  };
  c.reloj.utPorTramo = 10;
  c.reloj.tramosMinBatalla = 1;
  c.compania.preciosPlaza = [10, 20, 30];
  c.compania.multPrecioPlaza = 1;
  c.compania.provisionesBase = 500;
});
const D = 4 * ctx.config.reloj.tramosPorFranja;

interface Asalto {
  readonly ut: number;
  readonly ganador?: "A" | "B";
  readonly participantes?: readonly string[];
  readonly caidas?: readonly string[];
}

/**
 * Juega una senda con un guion de batallas fabricadas y decisiones fijas (primera parada; provisiones en el botín;
 * en el campamento número `comprarEn`, si se da, una plaza y su recluta) y devuelve lo mismo que runSenda (con las
 * desplegadas).
 */
function jugar(
  run0: RunState,
  guion: readonly Asalto[],
  comprarEn: number | null = null,
): { res: ResultadoSenda; plazaEn: number | null } {
  let run = run0;
  let k = 0;
  let plazaEn: number | null = null;
  let campamentos = 0;
  let enCampamento: string | null = null;
  const batallas: BatallaJugada[] = [];
  const primera = (a: readonly RunAction[]) => a.find((x) => x.type !== "abandonar") as RunAction;
  for (let guard = 0; guard < 300 && run.fase !== "fin"; guard++) {
    const legales = legalActions(ctx, run);
    if (run.fase === "ascenso") run = resolverAscensos(ctx, run);
    else if (run.fase === "despliegue") run = toBattle(ctx, run);
    else if (run.fase === "batalla") {
      const a = guion[k++];
      if (!a) throw new Error("guion corto");
      const setup = battleSetup(ctx, run);
      const out = fakeOutcome(ctx, run, {
        winner: a.ganador ?? "A",
        time: a.ut,
        ...(a.caidas ? { caidas: a.caidas } : {}),
        ...(a.participantes ? { participantes: a.participantes } : {}),
      });
      const r = resolveBattle(ctx, run, out);
      if (!r.ok) throw new Error(r.code);
      // Una entrada por parada, con todos sus asaltos (como runSenda).
      const previa = batallas.at(-1);
      const sigue = previa?.paradaId === setup.paradaId && setup.asalto > 1;
      const desplegadas = [
        ...new Set([
          ...(sigue ? (previa?.desplegadas ?? []) : []),
          ...Object.values(setup.unidades),
        ]),
      ].sort((x, y) => Number(x.slice(1)) - Number(y.slice(1)));
      const jugada: BatallaJugada = {
        paradaId: setup.paradaId,
        ganada: (a.ganador ?? "A") === "A",
        atascada: false,
        ut: (sigue ? (previa?.ut ?? 0) : 0) + a.ut,
        caidas: (sigue ? (previa?.caidas ?? 0) : 0) + (a.caidas?.length ?? 0),
        luz: setup.luz,
        asaltos: setup.asalto,
        desplegadas,
        metricas: [],
        conSentencia: false,
      };
      if (sigue) batallas[batallas.length - 1] = jugada;
      else batallas.push(jugada);
      run = r.run;
    } else if (run.fase === "botin") {
      const p = run.pendiente;
      const prov = p?.fase === "botin" ? p.opciones.find((o) => o.id === "provisiones") : undefined;
      run = act(ctx, run, prov ? { type: "elegirBotin", opcionId: prov.id } : primera(legales));
    } else if (run.fase === "campamento") {
      const p = run.pendiente;
      const id = p?.fase === "campamento" ? p.paradaId : null;
      if (id !== enCampamento) [enCampamento, campamentos] = [id, campamentos + 1];
      const comprar = campamentos === comprarEn;
      const plaza = legales.find((x) => x.type === "comprarPlaza");
      const recluta = legales.find((x) => x.type === "comprar");
      if (comprar && plaza && plazaEn === null) {
        plazaEn = run.reloj;
        run = act(ctx, run, plaza);
      } else if (comprar && recluta) run = act(ctx, run, recluta);
      else run = act(ctx, run, { type: "campamento", accion: "seguir" });
    } else if (run.fase === "mercado") run = act(ctx, run, { type: "salirDelMercado" });
    else run = act(ctx, run, primera(legales));
  }
  return { res: { run, batallas, acciones: [], error: null }, plazaEn };
}

// A: muerte permanente, victoria. u3 desplegada sin participar en la 1.ª, muere en la 2.ª; plaza y recluta en el
// segundo campamento; el jefe final, en dos asaltos de 30 UT. B: muerte permanente, derrota en la 2.ª batalla (la 1.ª, de 9 UT, gasta el tramo mínimo).
// C: modo clásico, victoria con u1 caída en la 1.ª.
const A = jugar(
  newRun(ctx, 11, "guardia", { muertePermanente: true }),
  [{ ut: 25, participantes: ["u1", "u2"] }, { ut: 40, caidas: ["u3"] }, { ut: 30 }, { ut: 30 }],
  2,
);
const B = jugar(newRun(ctx, 12, "guardia", { muertePermanente: true }), [
  { ut: 9 },
  { ut: 30, ganador: "B" },
]);
const C = jugar(newRun(ctx, 13, "guardia", { muertePermanente: false }), [
  { ut: 30, caidas: ["u1"] },
  { ut: 30 },
  { ut: 30 },
  { ut: 30 },
]);
const resumir = (seed: number, res: ResultadoSenda): ResumenSenda =>
  resumirSenda(ctx, { politica: "cauto", companyId: "guardia", seed }, res);
const rA = resumir(11, A.res);
const rB = resumir(12, B.res);
const rC = resumir(13, C.res);

describe("TC-650 métricas por senda del informe v2", () => {
  it("TC-650 modo, paradas, días, ascensos con su batalla, plazas con su tramo, reclutas y muertes con su parada", () => {
    const run = A.res.run as RunState;
    expect(run.resultado).toBe("victoria");
    expect(rA).toMatchObject({
      modo: "permanente",
      resultado: "victoria",
      paradas: 5,
      actoMaximo: 1,
      reclutadas: 1,
      muertes: 1,
      relojFinal: run.reloj,
      dias: run.reloj / D,
      sobrantes: run.provisiones,
      conHeroe: false,
    });
    // Rango 2 a los 20 de experiencia: u1 y u2 en la 2.ª batalla ganada (u3 murió en ella).
    expect(rA.ascensos).toEqual([
      { unidad: "u1", rango: 2, batalla: 2, acto: 1 },
      { unidad: "u2", rango: 2, batalla: 2, acto: 1 },
    ]);
    expect(rA.plazas).toEqual([{ reloj: A.plazaEn, precio: 10, lugar: "campamento" }]);
    const b2 = rA.batallas[1]?.paradaId as string;
    expect(rA.muertesDetalle).toEqual([
      { unidad: "u3", paradaId: b2, numeroParada: 3, causa: "muertePermanente" },
    ]);
    // Titulares: las vivas que participaron en la última batalla (u1 y u2 de rango 2, y la recluta).
    const recluta = run.compania.find((u) => u.key === "u4");
    expect(rA.rangosTitulares).toEqual([2, 2, recluta?.rank]);
    // Provisiones: ingreso y gasto por concepto según la crónica; la plaza se paga con su precio.
    const cambios = run.cronica.flatMap((e) => (e.tipo === "provisionesCambiadas" ? [e] : []));
    expect(rA.ingreso).toBe(
      cambios.filter((e) => e.cantidad > 0).reduce((s, e) => s + e.cantidad, 0),
    );
    expect(rA.gastos.plaza).toBe(10);
    expect(Object.values(rA.gastos).reduce((s, n) => s + n, 0)).toBe(
      -cambios.filter((e) => e.cantidad < 0).reduce((s, e) => s + e.cantidad, 0),
    );
    // B pierde en la parada 3 (la 2 es un campamento): derrota sin ascensos; C (clásico) asciende a las tres en la 2.ª.
    expect(rB).toMatchObject({ modo: "permanente", resultado: "derrota", numeroParada: 3 });
    expect(rB.ascensos).toEqual([]);
    expect(rC.modo).toBe("clasico");
    expect(rC.ascensos.map((a) => [a.unidad, a.batalla])).toEqual([
      ["u1", 2],
      ["u2", 2],
      ["u3", 2],
    ]);
    expect(rC).toMatchObject({ caidas: 1, muertes: 0, reclutadas: 0, plazas: [] });
    evidence("TC-650", "metricas-por-senda.json", { A: rA, B: rB, C: rC });
  });

  it("TC-650 el grupo y los indicadores por senda salen de esas métricas", () => {
    const inf = construirInforme([rA, rB], { ronda: 1, fecha: "2026-11-21", config: ctx.config });
    const p = inf.grupos[0]?.progresion;
    expect(p).toMatchObject({
      ascensosPorGanada: 2,
      primerAscensoMediana: 2,
      ascensosPrimerActo: 2,
      plazasPorSenda: 0.5,
      reclutadasPorSenda: 0.5,
      sobrantesPorGanada: rA.sobrantes,
    });
    const fila = (n: number) => inf.tablaFinal.find((f) => f.numero === n);
    expect(fila(7)).toMatchObject({ valor: 3 });
    expect(fila(8)).toMatchObject({ valor: 1, cumple: true });
    expect(fila(9)).toMatchObject({ valor: 0, cumple: false });
    expect(fila(20)).toMatchObject({ valor: 1 });
    expect(fila(21)).toMatchObject({ valor: 2, cumple: false });
    expect(fila(23)).toMatchObject({ valor: 2, cumple: false });
    expect(fila(26)).toMatchObject({ valores: [100, 0] });
    expect(fila(28)).toMatchObject({ valor: rA.sobrantes });
    evidence("TC-650", "indicadores-por-senda.json", inf.tablaFinal);
  });
});

describe("TC-651 métricas por batalla y participación", () => {
  it("TC-651 por batalla: tipo, UT, tramos, luz, participantes, desplegadas y bajas propias", () => {
    const run = A.res.run as RunState;
    expect(rA.batallas.map((b) => b.tipo)).toEqual(["batalla", "batalla", "jefeFinal"]);
    expect(rA.batallas.map((b) => b.ut)).toEqual([25, 40, 60]);
    // floor(UT / 10) con un mínimo de 1.
    expect(rA.batallas.map((b) => b.tramos)).toEqual([2, 4, 6]);
    expect(rA.batallas.map((b) => b.luz)).toEqual(
      run.cronica.flatMap((e) =>
        e.tipo === "batallaResuelta" ? [lightAt(ctx.config, e.reloj)] : [],
      ),
    );
    expect(rA.batallas.map((b) => b.participantes)).toEqual([
      ["u1", "u2"],
      ["u1", "u2", "u3"],
      ["u1", "u2", "u4"],
    ]);
    expect(rA.batallas.map((b) => b.desplegadas)).toEqual([
      ["u1", "u2", "u3"],
      ["u1", "u2", "u3"],
      ["u1", "u2", "u4"],
    ]);
    expect(rA.batallas.map((b) => b.bajas)).toEqual([0, 1, 0]);
    // La derrota no gasta tramos; en el modo clásico la caída es una baja propia.
    expect(rB.batallas.map((b) => [b.ganada, b.tramos])).toEqual([
      [true, 1],
      [false, 0],
    ]);
    expect(rC.batallas.map((b) => b.bajas)).toEqual([1, 0, 0]);
    evidence("TC-651", "metricas-por-batalla.json", {
      A: rA.batallas,
      B: rB.batallas,
      C: rC.batallas,
    });
  });

  it("TC-651 indicadores por batalla: duración, tramos, bajas por batalla ganada y desplegadas que no participan", () => {
    const perm = construirInforme([rA, rB], { ronda: 1, fecha: "2026-11-21", config: ctx.config });
    const fila = (n: number) => perm.tablaFinal.find((f) => f.numero === n);
    // UT 9, 25, 30, 40 y 60; tramos de las ganadas 1, 2, 4 y 6.
    expect(fila(13)).toMatchObject({ valores: [30, 60], cumple: false });
    expect(fila(14)).toMatchObject({ valores: [3, 6], cumple: true });
    // Una baja en 4 batallas ganadas; 1 desplegada ociosa de 15.
    // DEC-126 (ola 7): 0,04–0,12 bajas por batalla ganada en la senda larga.
    expect(fila(18)).toMatchObject({ valor: 0.25, cumple: false });
    expect(fila(25)).toMatchObject({ valor: 6.7, cumple: true });
    // Solo hay jefe final: élites y jefes de acto «sin datos».
    expect(fila(6)).toMatchObject({
      valores: [null, null, 100],
      texto: "— / — / 100 %",
      cumple: false,
    });
    const clasico = construirInforme([rC], {
      ronda: 1,
      fecha: "2026-11-21",
      config: ctx.config,
      modo: "clasico",
    });
    // Una caída en 3 batallas ganadas.
    expect(clasico.tablaFinal[17]).toMatchObject({
      valor: 0.33,
      objetivo: "0,2–0,45",
      cumple: true, // DEC-126: 0,33 entra en el objetivo reescalado del modo clásico
    });
    expect(clasico.grupos[0]?.progresion.pctNoParticipan).toBe(0);
    evidence("TC-651", "indicadores-por-batalla.json", {
      permanente: perm.tablaFinal.filter((f) => [6, 13, 14, 18, 25].includes(f.numero)),
      clasico: clasico.tablaFinal[17],
    });
  });
});

describe("TC-652 forma del informe y determinismo", () => {
  it("TC-652 en los dos modos el informe tiene 35 filas numeradas y en R1 mide justo los indicadores de la ronda", () => {
    const medidos = [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31,
    ];
    expect(INDICADORES.map((d) => d.numero)).toEqual(Array.from({ length: 35 }, (_, i) => i + 1));
    const informes = {
      permanente: construirInforme([rA, rB], { ronda: 1, fecha: "2026-11-21", config: ctx.config }),
      clasico: construirInforme([rC], {
        ronda: 1,
        fecha: "2026-11-21",
        config: ctx.config,
        modo: "clasico",
      }),
    };
    for (const [modo, inf] of Object.entries(informes)) {
      expect(inf.modo).toBe(modo);
      expect(inf.tablaFinal).toHaveLength(35);
      expect(inf.tablaFinal.map((f) => f.numero)).toEqual(
        Array.from({ length: 35 }, (_, i) => i + 1),
      );
      expect(inf.tablaFinal.filter((f) => f.medido).map((f) => f.numero)).toEqual(medidos);
      for (const f of inf.tablaFinal.filter((x) => !x.medido)) {
        expect(f).toMatchObject({ texto: "no medido en R1", cumple: null, valores: [] });
      }
      const md = informeMarkdown(inf);
      expect(md).toContain(modo === "permanente" ? "muerte permanente" : "modo clásico");
      const tabla = md.split("## 12. Tabla final")[1]?.split("## 13.")[0] ?? "";
      expect(tabla.split("\n").filter((l) => /^\| \d+ \| /.test(l))).toHaveLength(35);
      expect(md).toContain("## 13. Datos vigilados");
      expect(md).toContain("UT de batalla totales por senda ganada");
      expect(md).not.toMatch(/NaN|Infinity|undefined/);
    }
    evidence("TC-652", "informe-permanente.md", informeMarkdown(informes.permanente));
    evidence("TC-652", "informe-clasico.md", informeMarkdown(informes.clasico));
  });

  it("TC-652 dos ejecuciones con la misma entrada dan el mismo informe, JSON y Markdown", () => {
    const una = () => {
      const rs = [1, 2].flatMap((seed) =>
        (["permanente", "clasico"] as const).map((modo) =>
          resumirSenda(
            base,
            { politica: "cauto", companyId: "guardia", seed },
            runSenda(base, {
              seed,
              companyId: "guardia",
              politica: POLITICAS.cauto as Politica,
              muertePermanente: modo === "permanente",
            }),
          ),
        ),
      );
      return (["permanente", "clasico"] as const).map((modo) =>
        construirInforme(
          rs.filter((r) => r.modo === modo),
          { ronda: 1, fecha: "2026-11-21", config: base.config, modo },
        ),
      );
    };
    const [p1, c1] = una();
    const [p2, c2] = una();
    expect(stableHash(p2)).toBe(stableHash(p1));
    expect(stableHash(c2)).toBe(stableHash(c1));
    expect(informeMarkdown(p2 as never)).toBe(informeMarkdown(p1 as never));
    expect(p1?.sendas).toBe(2);
    expect(c1?.sendas).toBe(2);
    evidence("TC-652", "determinismo.json", {
      permanente: stableHash(p1),
      clasico: stableHash(c1),
    });
  }, 60_000);
});
