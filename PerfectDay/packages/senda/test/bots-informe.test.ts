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
import { batalla, fabricaResumen } from "./bots-datos";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const plazo = ctx.config.reloj.plazo;
// Tramos de un día (cuatro franjas), leídos de la configuración.
const D = 4 * ctx.config.reloj.tramosPorFranja;

const resumen = fabricaResumen(ctx);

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
      // Lo que emite la resolución de la batalla, tras su batallaResuelta.
      { tipo: "provisionesCambiadas", cantidad: 14, provisiones: 15, causa: "batalla" },
      { tipo: "unidadCaida", unidad: "u1", pv: 50, malherida: false },
      { tipo: "botinElegido", paradaId: "a1e1p0", opcionId: "vendas" },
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
    const parada = run.paradas.a1e1p0;
    expect(r.batallas).toEqual([
      {
        paradaId: "a1e1p0",
        acto: parada?.acto,
        tipo: "batalla",
        ut: 33,
        tramos: 3,
        luz: "dia",
        ganada: true,
        atascada: false,
        conRecargo: true,
        asaltos: 1,
        unidadesRival: 3,
        plantillaId: "v1_batalla_1",
        participantes: ["u1", "u2"],
        desplegadas: [],
        bajas: 1,
        // Sin runSenda no hay métricas de combate (R2).
        metricas: [],
        conSentencia: false,
      },
    ]);
    expect(r.gastos).toEqual({ descanso: 6 });
    expect(r.relojFinal).toBe(batallaEn + 3);
  });

  it("TC-476 con resultados de prueba el informe trae los apartados 1 a 13 y la tabla de los 34 indicadores (y el 35 de DEC-083)", () => {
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

    // Tabla final (los 34 de ESP-010 §8.1, objetivo de muerte permanente): cauto 62,5 % y aleatorio 50 % (no
    // cumplen); batallas normales 7 de 9; días de media según el plazo y 2 de 4 antes del plazo; luz 1/4/4 de 9.
    const fila = (n: number) => informe.tablaFinal.find((f) => f.numero === n);
    expect(informe.tablaFinal.map((f) => f.numero)).toEqual(
      Array.from({ length: 35 }, (_, i) => i + 1),
    );
    expect(fila(1)).toMatchObject({ valor: 62.5, cumple: false, medido: true });
    expect(fila(3)).toMatchObject({ valor: 50, cumple: false });
    expect(fila(4)).toMatchObject({ valor: 25, cumple: false });
    expect(fila(5)).toMatchObject({ valor: 77.8, cumple: false });
    expect(fila(7)).toMatchObject({ valor: 3, cumple: false });
    expect(fila(13)).toMatchObject({ valores: [40, 40], cumple: true });
    expect(fila(14)).toMatchObject({ valores: [4, 4], cumple: true });
    expect(fila(25)).toMatchObject({ valor: 0, cumple: true });
    expect(fila(29)).toMatchObject({ valor: 2.5, cumple: false });
    // Días de las cuatro ganadas de «cauto» (D/2, plazo, plazo + 3 y plazo + 2 tramos), leídos de la configuración.
    const dias = Math.round(((D / 2 + 3 * plazo + 5) / (4 * D)) * 100) / 100;
    expect(fila(30)).toMatchObject({ valores: [dias, 50] });
    expect(fila(31)).toMatchObject({ valores: [11.1, 44.4, 44.4], cumple: false });
    expect(fila(10)).toMatchObject({ medido: false, cumple: null, texto: "no medido en R1" });
    const atascadas = informe.vigilados.find((d) => d.nombre.startsWith("Batallas atascadas"));
    expect(atascadas).toMatchObject({ valor: 7.7, cumple: false });
    const md = informeMarkdown(informe);
    for (let n = 1; n <= 13; n++) expect(md).toContain(`## ${n}. `);
    expect(md).not.toContain("## 14. ");
    expect(md).not.toContain("### Duelo de luz");
    expect(md).toContain(
      "| 1 | Sendas ganadas por «cauto» (media de las compañías) | 7,5–15 % | 62,5 % | no cumple |",
    );
    expect(md).toContain(
      `| 30 | Días que dura una senda ganada; ganadas antes del plazo | 6,5–9 días; 50–80 % | ${String(dias).replace(".", ",")} días; 50 % |`,
    );
    expect(md).toContain(
      "| 10 | Unidades rivales por batalla, actos 1 / 2 / 3 | 3–4 / 4–5 / 5–6 | no medido en R1 | no medido |",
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
    const fila = (n: number) => informe.tablaFinal.find((f) => f.numero === n);
    for (const n of [1, 30, 31]) {
      expect(fila(n), String(n)).toMatchObject({ valor: null, texto: "sin datos", cumple: false });
    }
    expect(fila(3)).toMatchObject({ valor: 100, cumple: false });
    const atascadas = informe.vigilados.find((d) => d.nombre.startsWith("Batallas atascadas"));
    expect(atascadas).toMatchObject({ valor: null, cumple: false });
    const md = informeMarkdown(informe);
    expect(md).toContain("| sin datos | no cumple |");
    expect(md).not.toMatch(/NaN|Infinity/);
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
      // Las desplegadas salen de runSenda y las participantes son siempre desplegadas.
      expect(r.batallas.map((b) => b.desplegadas)).toEqual(res.batallas.map((b) => b.desplegadas));
      for (const b of r.batallas) {
        expect(b.desplegadas.length).toBeGreaterThan(0);
        expect(b.participantes.every((k) => b.desplegadas.includes(k))).toBe(true);
      }
      expect(r.relojFinal).toBe(res.run?.reloj);
      expect(r.modo).toBe("permanente");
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
    for (let n = 1; n <= 13; n++) expect(md).toContain(`## ${n}. `);
    expect(md).toContain("cofre/abrir: 1");
    expect(md).toContain("lobos/rodeo: 2");
    expect(md).toContain("corona_del_eclipse: 1");
    expect(md).toContain("### Duelo de luz");
    // Botín de codicioso: experiencia 2 de 3 (66,7 %), vendas 1 (33,3 %), provisiones 0 (0 %).
    const botin = informe.vigilados.find((d) => d.nombre.startsWith("Opción de botín"));
    expect(botin).toMatchObject({ valor: 66.7, cumple: false });
    expect(botin?.texto).toBe("máx. experiencia 66,7 % · mín. provisiones 0 %");
    evidence("TC-534", "informe-r2.md", md);
  });

  it("TC-534 la tabla final lleva los 34 indicadores de ESP-010 §8.1 (y el 35 de DEC-083) con el objetivo de cada modo", () => {
    const rs = [resumen({}), derrota({ numeroParada: 7 })];
    const permanente = construirInforme(rs, { ronda: 2, fecha: "2026-11-20", config: ctx.config });
    const clasico = construirInforme(
      rs.map((x) => ({ ...x, modo: "clasico" as const })),
      { ronda: 2, fecha: "2026-11-20", config: ctx.config, modo: "clasico" },
    );
    for (const inf of [permanente, clasico]) {
      expect(inf.tablaFinal.map((f) => f.numero)).toEqual(
        Array.from({ length: 35 }, (_, i) => i + 1),
      );
    }
    // Solo cambian los objetivos que ESP-010 §8.1 da distintos para el modo clásico y los que DEC-082 rebaja en el de
    // muerte permanente (1, 2, 3, 22, 23, 24 y 30).
    const distintos = permanente.tablaFinal
      .filter((f, i) => f.objetivo !== clasico.tablaFinal[i]?.objetivo)
      .map((f) => f.numero);
    expect(distintos).toEqual([1, 2, 3, 8, 9, 18, 19, 20, 22, 23, 24, 30]);
    const objetivo = (inf: typeof permanente, n: number) => inf.tablaFinal[n - 1]?.objetivo;
    expect([1, 2, 3, 22, 23, 24, 30].map((n) => objetivo(permanente, n))).toEqual([
      "7,5–15 %",
      "7,5–17,5 %",
      "Menos del 1 %",
      "1,4–2,8",
      "4,2–6,3",
      "1,96–2,45; 7–21 %",
      "6,5–9 días; 50–80 %", // DEC-126 (ola 7): reescalado a la senda larga
    ]);
    expect([1, 2, 3, 22, 23, 24, 30].map((n) => objetivo(clasico, n))).toEqual([
      "20–35 %",
      "20–40 %",
      "Menos del 2 %",
      "2–4",
      "6–9",
      "2,8–3,5; 10–30 %",
      "6,5–9 días; 50–70 %",
    ]);
    expect(permanente.tablaFinal[18]).toMatchObject({
      objetivo: "No aplica (solo por encuentros)",
      cumple: null,
    });
    expect(clasico.tablaFinal[18]).toMatchObject({ objetivo: "1–3", cumple: false });
    // La parada mediana de la derrota es la 7: por debajo de 21–34 (DEC-126; antes, 8–13).
    expect(permanente.tablaFinal[6]).toMatchObject({ valor: 7, cumple: false });
    evidence("TC-534", "tabla-final.json", {
      permanente: permanente.tablaFinal,
      clasico: clasico.tablaFinal,
    });
  });
});

describe("TC-535 informe sin datos", () => {
  it("TC-535 [alternativo] con cero sendas ganadas y sin compañías en el duelo de luz no divide por cero y marca «no cumple»", () => {
    const informe = construirInforme(
      [derrota({ seed: 1 }), derrota({ seed: 2, companyId: "circulo" })],
      { ronda: 2, fecha: "2026-11-20", config: ctx.config },
    );
    const fila = (n: number) => informe.tablaFinal.find((f) => f.numero === n);
    // Sin sendas ganadas, los indicadores «por senda ganada» y los de otras políticas salen «sin datos», no 0.
    for (const n of [2, 3, 8, 9, 20, 23, 24, 26, 28, 30]) {
      expect(fila(n), String(n)).toMatchObject({ valor: null, texto: "sin datos", cumple: false });
    }
    // El 19 no tiene objetivo con muerte permanente: sin datos y sin «cumple».
    expect(fila(19)).toMatchObject({ valor: null, texto: "sin datos", cumple: null });
    expect(fila(1)).toMatchObject({ valor: 0, cumple: false });
    const botin = informe.vigilados.find((d) => d.nombre.startsWith("Opción de botín"));
    expect(botin).toMatchObject({ valor: null, cumple: false });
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
    const fila = (n: number) => informe.tablaFinal.find((f) => f.numero === n);
    const vigilado = (t: string) => informe.vigilados.find((d) => d.nombre.startsWith(t));
    // 30: 1,5 días de media y las dos antes del plazo; 31: crepúsculo, día y noche de 4 batallas.
    expect(fila(30)).toMatchObject({ valores: [1.5, 100], cumple: false });
    expect(fila(31)).toMatchObject({ valores: [25, 50, 25], cumple: false });
    expect(fila(29)).toMatchObject({ valor: 20, cumple: true });
    // DEC-126 (ola 7): días perfectos reescalados a la senda larga (1,3–3,1).
    // DEC-130: sin objetivo (la frecuencia la decide la noche).
    expect(vigilado("Malos encuentros")).toMatchObject({ valor: 1, cumple: null });
    expect(vigilado("Días perfectos")).toMatchObject({ valor: 0.5, cumple: false });
    evidence("TC-537", "metricas.json", {
      resumenes: rs,
      grupo: g,
      tablaFinal: informe.tablaFinal,
    });
  });
});
