/** TC-476 (feliz) y TC-477 (alternativo): informe de balance y argumentos del simulador. REQ-075, ESP-009 §6. */
import { describe, expect, it } from "vitest";
import {
  POLITICAS,
  construirInforme,
  informeMarkdown,
  parseSimArgs,
  resumirSenda,
  runSenda,
  type BatallaResumida,
  type Politica,
  type ResumenSenda,
  type RunEvent,
} from "../src";
import { newRun } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const plazo = ctx.config.reloj.plazo;
const inicio = ctx.config.reloj.inicio;

const batalla = (
  luz: BatallaResumida["luz"],
  o: Partial<BatallaResumida> = {},
): BatallaResumida => ({
  paradaId: "a1e1p0",
  acto: 1,
  ut: 40,
  luz,
  ganada: true,
  atascada: false,
  conRecargo: false,
  ...o,
});

/** Resumen de senda fabricado: una victoria antes del plazo, de un día, sin descansos. */
function resumen(o: Partial<ResumenSenda>): ResumenSenda {
  return {
    politica: "cauto",
    companyId: "guardia",
    seed: 1,
    resultado: "victoria",
    error: null,
    paradaPerdida: null,
    numeroParada: null,
    relojInicio: inicio,
    relojFinal: inicio + 720,
    plazo,
    batallas: [batalla("dia")],
    altos: { raso: 0, campamento: 0 },
    acampadas: { raso: 0, campamento: 0 },
    gastoDescansos: 0,
    ingreso: 40,
    minutosVigilia: 0,
    caidas: 0,
    cicatrices: 0,
    muertes: 0,
    malosEncuentros: { marcha: 0, acampada: 0 },
    diasPerfectos: 0,
    diasCerrados: 0,
    botin: {},
    ...o,
  };
}

const derrota = (o: Partial<ResumenSenda>): ResumenSenda =>
  resumen({
    resultado: "derrota",
    paradaPerdida: "a1e3p0",
    numeroParada: 3,
    batallas: [batalla("dia"), batalla("dia"), batalla("noche", { ganada: false })],
    ...o,
  });

describe("TC-476 informe de balance", () => {
  it("TC-476 resumirSenda saca de la crónica descansos, gasto, ingreso, vigilia, caídas y batallas", () => {
    const base = newRun(ctx, 1, "guardia");
    // Senda de tres actos: el plazo es el de la configuración (4320, la medianoche que cierra el día 3).
    const despierta = inicio + ctx.config.reloj.vigilia.horas * 60; // empieza la vigilia
    const alba3 = inicio + 2 * 1440; // alba del día 3
    const batallaEn = plazo + 60; // pasado el plazo: lleva recargo
    const cronica: RunEvent[] = [
      ...base.cronica,
      {
        tipo: "relojAvanzado",
        minutos: despierta + 100 - inicio,
        reloj: despierta + 100,
        causa: "marcha",
      },
      { tipo: "diaCerrado", dia: 1, batallas: 0, caidas: 0, perfecto: false },
      { tipo: "relojAvanzado", minutos: alba3 - despierta - 100, reloj: alba3, causa: "descanso" },
      { tipo: "provisionesCambiadas", cantidad: -6, provisiones: 4, causa: "descanso" },
      {
        tipo: "descansoHecho",
        descanso: "acamparAlba",
        lugar: "raso",
        pagado: true,
        comoAlto: false,
        coste: 6,
      },
      { tipo: "diaCerrado", dia: 2, batallas: 0, caidas: 0, perfecto: false },
      { tipo: "relojAvanzado", minutos: 120, reloj: alba3 + 120, causa: "descanso" },
      {
        tipo: "descansoHecho",
        descanso: "alto",
        lugar: "raso",
        pagado: true,
        comoAlto: false,
        coste: 3,
      },
      {
        tipo: "relojAvanzado",
        minutos: batallaEn - alba3 - 120,
        reloj: batallaEn,
        causa: "marcha",
      },
      { tipo: "provisionesCambiadas", cantidad: 14, provisiones: 15, causa: "batalla" },
      { tipo: "unidadCaida", unidad: "u1", pv: 50, malherida: false },
      { tipo: "botinElegido", paradaId: "a1e1p0", opcionId: "vendas" },
      {
        tipo: "batallaResuelta",
        paradaId: "a1e1p0",
        ganada: true,
        motivo: "victoria",
        ut: 33,
        rival: "x",
        masValiosa: null,
        reloj: batallaEn,
        luz: "dia",
      },
      { tipo: "diaCerrado", dia: 3, batallas: 1, caidas: 1, perfecto: false },
    ];
    const run = {
      ...base,
      cronica,
      reloj: batallaEn + 40,
      diasCerrados: 3,
      diasPerfectos: 0,
      fase: "fin" as const,
      resultado: "victoria" as const,
    };
    const r = resumirSenda(
      ctx,
      { politica: "cauto", companyId: "guardia", seed: 1 },
      { run, batallas: [], acciones: [], error: null },
    );
    // Vigilia: 100 min desde las 24 h tras la acampada inicial; la acampada no cuenta; tras ella no se llega a 24 h.
    expect(r.minutosVigilia).toBe(100);
    expect(r.acampadas).toEqual({ raso: 1, campamento: 0 });
    expect(r.altos).toEqual({ raso: 1, campamento: 0 });
    expect(r.gastoDescansos).toBe(9);
    expect(r.ingreso).toBe(14);
    expect(r.caidas).toBe(1);
    expect(r.botin).toEqual({ vendas: 1 });
    expect(r.diasCerrados).toBe(3);
    expect(r.batallas).toEqual([
      {
        paradaId: "a1e1p0",
        acto: 1,
        ut: 33,
        luz: "dia",
        ganada: true,
        atascada: false,
        conRecargo: true,
      },
    ]);
    expect(r.relojFinal).toBe(batallaEn + 40);
  });

  it("TC-476 con resultados de prueba el informe trae los apartados 1 a 6, 8, 10 y 11 y la tabla final de R1", () => {
    const resumenes: ResumenSenda[] = [
      // cauto · guardia: 3 de 4 (75 %); 2 victorias antes del plazo y 1 después.
      resumen({ seed: 1 }),
      resumen({ seed: 2, relojFinal: plazo }),
      resumen({
        seed: 3,
        relojFinal: plazo + 120,
        batallas: [batalla("noche", { conRecargo: true }), batalla("crepusculo")],
        acampadas: { raso: 1, campamento: 0 },
        gastoDescansos: 6,
        minutosVigilia: 90,
      }),
      derrota({ seed: 4, caidas: 2, cicatrices: 1 }),
      // cauto · circulo: 1 de 2 (50 %).
      resumen({
        seed: 1,
        companyId: "circulo",
        relojFinal: plazo + 60,
        batallas: [batalla("noche")],
      }),
      derrota({
        seed: 2,
        companyId: "circulo",
        batallas: [batalla("noche", { ganada: false, atascada: true })],
      }),
      // aleatorio · guardia: 1 de 2 (50 %).
      resumen({ seed: 1, politica: "aleatorio" }),
      derrota({ seed: 2, politica: "aleatorio" }),
    ];
    const informe = construirInforme(resumenes, {
      ronda: 1,
      fecha: "2026-11-20",
      config: ctx.config,
    });
    const g = informe.grupos;
    expect(g.map((x) => `${x.politica}/${x.companyId}`)).toEqual([
      "cauto/guardia",
      "cauto/circulo",
      "aleatorio/guardia",
    ]);
    const guardia = g[0];
    expect(guardia?.pctGanadas).toBe(75);
    expect(guardia?.histogramaPerdida).toEqual({ a1e3p0: 1 });
    expect(guardia?.medianaParadaPerdida).toBe(3);
    // Medianas de 0,5 días, (plazo − inicio) / 1440 y algo más: la del medio.
    expect(guardia?.diasMediana).toBe(Math.round(((plazo - inicio) / 1440) * 100) / 100);
    expect(guardia?.pctAntesDelPlazo).toBe(66.7);
    expect(guardia?.horasMargenMediana).toBe(0);
    expect(guardia?.batallasConRecargo).toBe(1);
    expect(guardia?.batallasPorLuz).toEqual({ dia: 4, crepusculo: 1, noche: 2 });
    expect(guardia?.porLuzMayoritaria.dia).toEqual({ sendas: 3, ganadas: 2 });
    expect(guardia?.acampadasRaso).toBe(0.25);
    expect(guardia?.pctGastoDescansos).toBe(3.8);
    expect(guardia?.horasVigilia).toBe(0.38);
    expect(guardia?.caidas).toBe(0.5);
    expect(guardia?.ut["1"]).toEqual({ n: 7, p10: 40, mediana: 40, p90: 40 });
    expect(g[1]?.atascadas).toBe(1);

    // Tabla final: cauto 62,5 % (cumple), aleatorio 50 % (no), antes del plazo 2 de 4 (cumple),
    // noche o crepúsculo 5 de 9 batallas de cauto (no), atascadas 1 de 13 (no).
    expect(informe.tablaFinal.map((f) => [f.valor, f.cumple])).toEqual([
      [62.5, true],
      [50, false],
      [50, true],
      [55.6, false],
      [7.7, false],
    ]);
    const md = informeMarkdown(informe);
    for (const n of [1, 2, 3, 4, 5, 6, 8, 10, 11]) expect(md).toContain(`## ${n}. `);
    for (const n of [7, 9]) expect(md).not.toContain(`## ${n}. `);
    expect(md).not.toMatch(/duelo/i);
    expect(md).toContain(
      "| Sendas ganadas por «cauto» (media de las compañías) | 50–70 % | 62,5 % | cumple |",
    );
    expect(md).toContain(
      "| Sendas ganadas por «aleatorio» (media de las compañías) | Menos del 25 % | 50 % | no cumple |",
    );
    evidence("TC-476", "informe.json", informe);
    evidence("TC-476", "informe.md", md);
  });

  it("TC-476 sin datos de una política el indicador queda «no cumple» y no divide por cero", () => {
    const informe = construirInforme([resumen({ politica: "aleatorio", batallas: [] })], {
      ronda: 1,
      fecha: "2026-11-20",
      config: ctx.config,
    });
    const [cautoFila, aleatorioFila, plazoFila, luzFila, atascadasFila] = informe.tablaFinal;
    expect(cautoFila).toMatchObject({ valor: null, cumple: false });
    expect(aleatorioFila).toMatchObject({ valor: 100, cumple: false });
    expect(plazoFila).toMatchObject({ valor: null, cumple: false });
    expect(luzFila).toMatchObject({ valor: null, cumple: false });
    expect(atascadasFila).toMatchObject({ valor: null, cumple: false });
    expect(informeMarkdown(informe)).toContain("| — | no cumple |");
  });

  it("TC-476 tres sendas reales se resumen sin errores y su informe es coherente con runSenda", () => {
    const resumenes = [1, 2, 3].map((seed) => {
      const res = runSenda(ctx, {
        seed,
        companyId: "cazadores",
        politica: POLITICAS.cauto as Politica,
      });
      const r = resumirSenda(ctx, { politica: "cauto", companyId: "cazadores", seed }, res);
      expect(r.batallas.map((b) => b.luz)).toEqual(res.batallas.map((b) => b.luz));
      expect(r.relojFinal).toBe(res.run?.reloj);
      return r;
    });
    const informe = construirInforme(resumenes, {
      ronda: 1,
      fecha: "2026-11-20",
      config: ctx.config,
    });
    expect(informe.grupos[0]?.sendas).toBe(3);
    expect(informe.grupos[0]?.batallas).toBe(resumenes.reduce((s, r) => s + r.batallas.length, 0));
  });
});

describe("TC-477 argumentos del simulador", () => {
  it("TC-477 [alternativo] valores por defecto, argumentos válidos y cada argumento no válido con su mensaje", () => {
    expect(parseSimArgs([])).toEqual({
      ok: true,
      args: { sendas: 1000, semillaInicial: 1, politica: "todas", ronda: 1, fecha: null },
    });
    expect(parseSimArgs(["200", "5", "cauto", "1", "2026-11-20"])).toEqual({
      ok: true,
      args: { sendas: 200, semillaInicial: 5, politica: "cauto", ronda: 1, fecha: "2026-11-20" },
    });
    const malos: Record<string, readonly string[]> = {
      sendas: ["0"],
      "sendas no numéricas": ["mil"],
      semillaInicial: ["10", "-1"],
      política: ["10", "1", "temerario"],
      ronda: ["10", "1", "cauto", "4"],
      fecha: ["10", "1", "cauto", "1", "2026-02-30"],
      "fecha mal formada": ["10", "1", "cauto", "1", "20-11-2026"],
      sobran: ["10", "1", "cauto", "1", "2026-11-20", "extra"],
    };
    const mensajes: Record<string, string> = {};
    for (const [nombre, argv] of Object.entries(malos)) {
      const r = parseSimArgs(argv);
      expect(r.ok, nombre).toBe(false);
      if (!r.ok) {
        expect(r.code).toBe("ARGUMENTO_INVALIDO");
        mensajes[nombre] = r.message;
      }
    }
    expect(mensajes.sendas).toMatch(/^sendas /);
    expect(mensajes.semillaInicial).toMatch(/^semillaInicial /);
    expect(mensajes["política"]).toMatch(/^política desconocida: temerario/);
    expect(mensajes.ronda).toMatch(/^ronda /);
    expect(mensajes.fecha).toMatch(/^fecha /);
    expect(mensajes.sobran).toMatch(/^sobran argumentos/);
    evidence("TC-477", "argumentos.json", mensajes);
  });
});
