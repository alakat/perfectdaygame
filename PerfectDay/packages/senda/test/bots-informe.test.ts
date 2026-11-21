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
  type RunState,
} from "../src";
import { newRun } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const plazo = ctx.config.reloj.plazo;
// Tramos de un día (cuatro franjas), leídos de la configuración.
const D = 4 * ctx.config.reloj.tramosPorFranja;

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

/** Resumen de senda fabricado: una victoria antes del plazo, de medio día, sin descansos. */
function resumen(o: Partial<ResumenSenda>): ResumenSenda {
  const relojFinal = o.relojFinal ?? D / 2;
  return {
    politica: "cauto",
    companyId: "guardia",
    seed: 1,
    ascension: 0,
    resultado: "victoria",
    error: null,
    paradaPerdida: null,
    numeroParada: null,
    relojFinal,
    dias: relojFinal / D,
    plazo,
    batallas: [batalla("dia")],
    altos: { raso: 0, campamento: 0 },
    acampadas: { raso: 0, campamento: 0 },
    gastoDescansos: 0,
    ingreso: 40,
    tramosVigilia: 0,
    caidas: 0,
    cicatrices: 0,
    muertes: 0,
    malosEncuentros: { marcha: 0, acampada: 0 },
    diasPerfectos: 0,
    diasCerrados: 0,
    botin: {},
    aflicciones: 0,
    maldicionesAlFinal: 0,
    sendaPerfecta: false,
    elecciones: { mercado: {}, encuentros: {}, malosEncuentros: {}, pactos: {}, campamento: {} },
    duelos: [],
    ensenanzas: {},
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
    // Senda de tres actos: el plazo es el de la configuración (reloj.plazo), sin fijar su valor.
    const despierta = ctx.config.reloj.vigilia.tramos; // empieza la vigilia
    const finAcampada = plazo - 15; // fin de la última acampada, 15 tramos antes del plazo
    const batallaEn = plazo + 2; // pasado el plazo: lleva refuerzos
    const cronica: RunEvent[] = [
      ...base.cronica,
      {
        tipo: "relojAvanzado",
        tramos: despierta + 3,
        reloj: despierta + 3,
        causa: "marcha",
      },
      { tipo: "diaCerrado", dia: 1, batallas: 0, bajas: 0, perfecto: false },
      {
        tipo: "relojAvanzado",
        tramos: finAcampada - despierta - 3,
        reloj: finAcampada,
        causa: "descanso",
      },
      { tipo: "provisionesCambiadas", cantidad: -6, provisiones: 4, causa: "descanso" },
      {
        tipo: "descansoHecho",
        descanso: "acamparAlba",
        lugar: "raso",
        pagado: true,
        comoAlto: false,
        coste: 6,
      },
      { tipo: "diaCerrado", dia: 2, batallas: 0, bajas: 0, perfecto: false },
      { tipo: "relojAvanzado", tramos: 3, reloj: finAcampada + 3, causa: "descanso" },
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
        tramos: batallaEn - finAcampada - 3,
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
        tramos: 3,
        asaltos: 1,
        plantillaId: "v1_batalla_1",
        unidadesRival: 3,
        participantes: ["u1", "u2"],
      },
      { tipo: "diaCerrado", dia: 3, batallas: 1, bajas: 1, perfecto: false },
    ];
    const run = {
      ...base,
      cronica,
      reloj: batallaEn + 3,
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
    // Vigilia: 3 tramos desde los vigilia.tramos tras el inicio; la acampada no cuenta; tras ella no se llega.
    expect(r.tramosVigilia).toBe(3);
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
    expect(r.relojFinal).toBe(batallaEn + 3);
  });

  it("TC-476 con resultados de prueba el informe trae los apartados 1 a 6, 8, 10 y 11 y la tabla final de R1", () => {
    const resumenes: ResumenSenda[] = [
      // cauto · guardia: 3 de 4 (75 %); 2 victorias antes del plazo y 1 después.
      resumen({ seed: 1 }),
      resumen({ seed: 2, relojFinal: plazo }),
      resumen({
        seed: 3,
        relojFinal: plazo + 3,
        batallas: [batalla("noche", { conRecargo: true }), batalla("crepusculo")],
        acampadas: { raso: 1, campamento: 0 },
        gastoDescansos: 6,
        tramosVigilia: 3,
      }),
      derrota({ seed: 4, caidas: 2, cicatrices: 1 }),
      // cauto · circulo: 1 de 2 (50 %).
      resumen({
        seed: 1,
        companyId: "circulo",
        relojFinal: plazo + 2,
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
    // Medianas de 0,5 días, plazo / D y algo más: la del medio.
    expect(guardia?.diasMediana).toBe(Math.round((plazo / D) * 100) / 100);
    expect(guardia?.pctAntesDelPlazo).toBe(66.7);
    expect(guardia?.tramosMargenMediana).toBe(0);
    expect(guardia?.batallasConRecargo).toBe(1);
    expect(guardia?.batallasPorLuz).toEqual({ dia: 4, crepusculo: 1, noche: 2 });
    expect(guardia?.porLuzMayoritaria.dia).toEqual({ sendas: 3, ganadas: 2 });
    expect(guardia?.acampadasRaso).toBe(0.25);
    expect(guardia?.pctGastoDescansos).toBe(3.8);
    expect(guardia?.tramosVigilia).toBe(0.75);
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
    const porDefecto = { modo: "ambos", sets: [], hilos: null };
    expect(parseSimArgs([])).toEqual({
      ok: true,
      args: {
        sendas: 1000,
        semillaInicial: 1,
        politica: "todas",
        ronda: 1,
        fecha: null,
        ...porDefecto,
      },
    });
    expect(parseSimArgs(["200", "5", "cauto", "1", "2026-11-20"])).toEqual({
      ok: true,
      args: {
        sendas: 200,
        semillaInicial: 5,
        politica: "cauto",
        ronda: 1,
        fecha: "2026-11-20",
        ...porDefecto,
      },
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

/** Senda terminada fabricada a partir de una crónica de prueba (el resto del estado, el de una senda nueva). */
function sendaCon(
  cronica: readonly RunEvent[],
  o: Partial<
    Pick<RunState, "reloj" | "resultado" | "diasCerrados" | "diasPerfectos" | "reliquias">
  > = {},
): RunState {
  const base = newRun(ctx, 1, "guardia");
  return {
    ...base,
    cronica: [...base.cronica, ...cronica],
    fase: "fin",
    resultado: o.resultado ?? "victoria",
    reloj: o.reloj ?? D,
    diasCerrados: o.diasCerrados ?? 0,
    diasPerfectos: o.diasPerfectos ?? 0,
    reliquias: o.reliquias ?? [],
  };
}
const resumirFabricada = (run: RunState, politica = "cauto", seed = 1): ResumenSenda =>
  resumirSenda(
    ctx,
    { politica, companyId: run.companyId, seed },
    {
      run,
      batallas: [],
      acciones: [],
      error: null,
    },
  );
const resuelta = (luz: BatallaResumida["luz"], reloj: number, paradaId = "a1e1p0"): RunEvent => ({
  tipo: "batallaResuelta",
  paradaId,
  ganada: true,
  motivo: "victoria",
  ut: 50,
  rival: "x",
  masValiosa: null,
  reloj,
  luz,
  tramos: 5,
  asaltos: 1,
  plantillaId: "v1_batalla_1",
  unidadesRival: 3,
  participantes: ["u1", "u2", "u3"],
});

describe("TC-534 informe completo de la senda completa", () => {
  it("TC-534 el apartado 9 cuenta las elecciones a partir de run.cronica", () => {
    const run = sendaCon(
      [
        { tipo: "botinElegido", paradaId: "a1e1p0", opcionId: "experiencia" },
        { tipo: "botinElegido", paradaId: "a1e2p0", opcionId: "experiencia" },
        { tipo: "botinElegido", paradaId: "a1e3p0", opcionId: "vendas" },
        { tipo: "compra", paradaId: "a1e2p1", articuloId: "recluta.0", precio: 12 },
        { tipo: "compra", paradaId: "a1e2p1", articuloId: "recluta.2", precio: 9 },
        { tipo: "compra", paradaId: "a1e2p1", articuloId: "reliquia.farol", precio: 30 },
        { tipo: "compra", paradaId: "a1e2p1", articuloId: "quitarAfliccion", precio: 8 },
        { tipo: "opcionElegida", paradaId: "a1e3p1", encuentroId: "cofre", opcionId: "abrir" },
        { tipo: "opcionElegida", paradaId: null, encuentroId: "lobos", opcionId: "rodeo" },
        { tipo: "opcionElegida", paradaId: null, encuentroId: "lobos", opcionId: "rodeo" },
        { tipo: "reliquiaObtenida", reliquiaId: "corona_del_eclipse", clase: "pacto" },
        { tipo: "reliquiaObtenida", reliquiaId: "farol", clase: "reliquia" },
        { tipo: "campamentoUsado", paradaId: "a1e4p0", accion: "entrenar" },
      ],
      { reliquias: ["farol", "corona_del_eclipse", "bolsa_agujereada"] },
    );
    const r = resumirFabricada(run, "codicioso");
    expect(r.botin).toEqual({ experiencia: 2, vendas: 1 });
    expect(r.elecciones).toEqual({
      mercado: { recluta: 2, "reliquia.farol": 1, quitarAfliccion: 1 },
      encuentros: { "cofre/abrir": 1 },
      malosEncuentros: { "lobos/rodeo": 2 },
      pactos: { corona_del_eclipse: 1 },
      campamento: { entrenar: 1 },
    });
    expect(r.maldicionesAlFinal).toBe(1);
    const informe = construirInforme([r, resumen({ politica: "cauto" })], {
      ronda: 2,
      fecha: "2026-11-20",
      config: ctx.config,
    });
    const md = informeMarkdown(informe);
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) expect(md).toContain(`## ${n}. `);
    expect(md).toContain("cofre/abrir: 1");
    expect(md).toContain("lobos/rodeo: 2");
    expect(md).toContain("corona_del_eclipse: 1");
    expect(md).toContain("### Duelo de luz");
    // Botín de codicioso: experiencia 2 de 3 (66,7 %), vendas 1 (33,3 %), provisiones 0 (0 %).
    const botin = informe.tablaFinal.find((f) => f.indicador.startsWith("Opción de botín"));
    expect(botin).toMatchObject({ valor: 66.7, cumple: false });
    expect(botin?.texto).toBe("máx. experiencia 66,7 % · mín. provisiones 0 %");
    evidence("TC-534", "informe-r2.md", md);
  });

  it("TC-534 la tabla final lleva los 13 indicadores de ESP-008 §14 que mide el simulador y las atascadas", () => {
    const informe = construirInforme([resumen({}), derrota({ numeroParada: 7 })], {
      ronda: 2,
      fecha: "2026-11-20",
      config: ctx.config,
    });
    expect(informe.tablaFinal.map((f) => f.objetivo)).toEqual([
      "25–40 %",
      "Menos del 5 %",
      "En el segundo acto (paradas 6–10)",
      "50–70 %",
      "2,5–3,5 días",
      "25–45 %",
      "8–15 puntos",
      "0,8–1,5",
      "10–20 %",
      "1–3",
      "10 puntos como máximo",
      "0,5–1,5",
      "Ninguna por encima del 45 % ni por debajo del 8 %",
      "Menos del 1 %",
    ]);
    const parada = informe.tablaFinal[2];
    expect(parada).toMatchObject({ valor: 7, cumple: true });
    evidence("TC-534", "tabla-final.json", informe.tablaFinal);
  });
});

describe("TC-535 informe sin datos", () => {
  it("TC-535 [alternativo] con cero sendas ganadas y sin compañías en el duelo de luz no divide por cero y marca «no cumple»", () => {
    const informe = construirInforme(
      [derrota({ seed: 1 }), derrota({ seed: 2, companyId: "circulo" })],
      { ronda: 2, fecha: "2026-11-20", config: ctx.config },
    );
    const por = (inicioTexto: string) =>
      informe.tablaFinal.find((f) => f.indicador.startsWith(inicioTexto));
    for (const t of [
      "Sendas ganadas por «aleatorio»",
      "Sendas ganadas que terminan antes",
      "Días que dura",
      "Ventaja de luchar",
      "Días perfectos",
      "Muertes definitivas",
      "Opción de botín",
    ]) {
      expect(por(t), t).toMatchObject({ valor: null, cumple: false });
    }
    expect(por("Sendas ganadas por «cauto»")).toMatchObject({ valor: 0, cumple: false });
    expect(informe.grupos.every((g) => g.duelo.ventaja === null)).toBe(true);
    const md = informeMarkdown(informe);
    expect(md).not.toMatch(/NaN|Infinity/);
    evidence("TC-535", "informe-sin-datos.md", md);
  });
});

describe("TC-537 métricas del reloj y de las penalizaciones", () => {
  it("TC-537 días por senda, batallas por luz, gasto en descansos, malos encuentros y días perfectos", () => {
    const dosDias = sendaCon(
      [
        { tipo: "malEncuentro", encuentroId: "lobos", origen: "marcha" },
        { tipo: "malEncuentro", encuentroId: "pesadillas", origen: "acampada" },
        {
          tipo: "afliccionRecibida",
          unidad: "u1",
          afliccionId: "miedo_a_la_oscuridad",
          restantes: 3,
        },
        {
          tipo: "descansoHecho",
          descanso: "acamparOcaso",
          lugar: "campamento",
          pagado: true,
          comoAlto: false,
          coste: 3,
        },
        {
          tipo: "descansoHecho",
          descanso: "alto",
          lugar: "raso",
          pagado: true,
          comoAlto: false,
          coste: 3,
        },
        { tipo: "provisionesCambiadas", cantidad: 14, provisiones: 30, causa: "batalla" },
        { tipo: "provisionesCambiadas", cantidad: 16, provisiones: 46, causa: "batalla" },
        { tipo: "provisionesCambiadas", cantidad: -6, provisiones: 40, causa: "descanso" },
        resuelta("dia", 15),
        resuelta("noche", 35, "a1e2p0"),
        resuelta("crepusculo", 25, "a2e1p0"),
        { tipo: "diaCerrado", dia: 1, batallas: 2, bajas: 0, perfecto: true },
      ],
      { reloj: 2 * D, diasCerrados: 2, diasPerfectos: 1 },
    );
    const unDia = sendaCon([resuelta("dia", 17)], { reloj: D });
    const rs = [resumirFabricada(dosDias, "cauto", 1), resumirFabricada(unDia, "cauto", 2)];
    expect(rs[0]?.relojFinal).toBe(2 * D);
    expect(rs[0]?.malosEncuentros).toEqual({ marcha: 1, acampada: 1 });
    expect(rs[0]?.aflicciones).toBe(1);
    expect(rs[0]?.gastoDescansos).toBe(6);
    expect(rs[0]?.ingreso).toBe(30);
    expect(rs[0]?.altos).toEqual({ raso: 1, campamento: 0 });
    expect(rs[0]?.acampadas).toEqual({ raso: 0, campamento: 1 });
    const informe = construirInforme(rs, { ronda: 2, fecha: "2026-11-20", config: ctx.config });
    const g = informe.grupos[0];
    expect(g?.diasMedia).toBe(1.5);
    expect(g?.diasMediana).toBe(1.5);
    expect(g?.batallasPorLuz).toEqual({ dia: 2, crepusculo: 1, noche: 1 });
    expect(g?.pctPorLuz).toEqual({ dia: 50, crepusculo: 25, noche: 25 });
    expect(g?.pctGastoDescansos).toBe(20);
    expect(g?.malosEncuentros).toEqual({ marcha: 0.5, acampada: 0.5 });
    expect(g?.diasPerfectosPorGanada).toBe(0.5);
    expect(g?.afliccionesPorSenda).toBe(0.5);
    const fila = (t: string) => informe.tablaFinal.find((f) => f.indicador.startsWith(t));
    expect(fila("Días que dura")).toMatchObject({ valor: 1.5, cumple: false });
    expect(fila("Batallas que empiezan de noche")).toMatchObject({ valor: 50, cumple: false });
    expect(fila("Provisiones gastadas")).toMatchObject({ valor: 20, cumple: true });
    expect(fila("Malos encuentros")).toMatchObject({ valor: 1, cumple: true });
    expect(fila("Días perfectos")).toMatchObject({ valor: 0.5, cumple: false });
    evidence("TC-537", "metricas.json", {
      resumenes: rs,
      grupo: g,
      tablaFinal: informe.tablaFinal,
    });
  });
});
