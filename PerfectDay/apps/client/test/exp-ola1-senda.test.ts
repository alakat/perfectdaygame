// Ola 1 de feedback de La Senda (TC-966, unitario): el parte se genera de los eventos del núcleo (A-03), el desglose
// de la recompensa y las consecuencias de la batalla (A-04), la derrota explicada (A-07), los textos de ayuda con
// las cifras de la configuración efectiva (A-10) y la experiencia final de una decisión (P-04).
import { describe, expect, it } from "vitest";
import {
  applyAction,
  arrivals,
  createRun,
  effectiveConfig,
  legalActions,
  utPerStretch,
  type RunEvent,
  type RunState,
  type SendaConfig,
  type SendaCtx,
} from "@perfectday/senda";
import { AYUDA, ayudaDe, IDS_CON_CIFRAS } from "../src/game/ayuda";
import { experienciaFinal, quePasaria, textoExperienciaFinal } from "../src/game/senda/botin";
import { sendaContext } from "../src/game/senda/context";
import {
  generarParte,
  parteDeDia,
  ramaDeAzar,
  TEXTO_NUEVO_DIA,
  type Parte,
} from "../src/game/senda/parte";
import { desgloseRecompensa, explicacionDerrota, lineasTrasBatalla } from "../src/game/senda/tras";
import { duracionParte } from "../src/ui/senda/Parte";

function contexto(): SendaCtx {
  const r = sendaContext();
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx;
}
const ctx = contexto();
const config = effectiveConfig(ctx, 0);

function crear(seed: number): RunState {
  const r = createRun(ctx, { seed, companyId: "guardia" });
  if (!r.ok) throw new Error(r.message);
  return r.run;
}
const nueva = (): RunState => crear(20261119);

/** Aplica la acción y devuelve el parte que vería el jugador. */
function parteDe(run: RunState, action: Parameters<typeof applyAction>[2]) {
  const r = applyAction(ctx, run, action);
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return { parte: generarParte(ctx, run, r.run, r.eventos, action), despues: r.run, ev: r.eventos };
}
const linea = (p: Parte | null, id: string) => p?.lineas.find((l) => l.id === id);
const textos = (p: Parte | null) => (p?.lineas ?? []).map((l) => l.texto).join("\n");

/** La primera parada elegible convertida en `tipo`. */
function conPrimera(run: RunState, tipo: "encrucijada" | "campamento" | "batalla"): RunState {
  const id = arrivals(ctx, run)[0]?.paradaId ?? "";
  const p = run.paradas[id];
  if (!p) throw new Error("sin parada");
  return { ...run, paradas: { ...run.paradas, [id]: { ...p, tipo } } };
}
function marchar(run: RunState): RunState {
  const a = legalActions(ctx, run).find((x) => x.type === "elegirParada");
  if (!a) throw new Error("sin parada");
  const r = applyAction(ctx, run, a);
  if (!r.ok) throw new Error(r.message);
  return r.run;
}
/** Senda ante la encrucijada `id` (se prueban semillas hasta que sale). */
function enEncuentro(id: string, preparar: (r: RunState) => RunState = (r) => r): RunState {
  for (let seed = 1; seed < 4000; seed++) {
    const run = marchar(conPrimera(preparar(crear(seed)), "encrucijada"));
    if (run.pendiente?.fase === "encrucijada" && run.pendiente.encuentroId === id) return run;
  }
  throw new Error(`no sale ${id}`);
}

describe("TC-966 A-03 parte generado de los eventos", () => {
  it("TC-966 una marcha de día da un parte breve con el reloj antes → después y sus tramos", () => {
    const run = conPrimera(nueva(), "campamento");
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    const { parte, despues } = parteDe(run, { type: "elegirParada", paradaId: l.paradaId });
    expect(parte?.titulo).toBe("Marcha");
    expect(parte?.modo).toBe("breve");
    expect(parte?.nuevoDia).toBe(false);
    expect(linea(parte, "reloj")?.texto).toBe(
      `Reloj: Día 1 · Alba → Día 1 · Alba (+${l.tramos} tramos).`,
    );
    expect(despues.reloj).toBe(run.reloj + l.tramos);
    // Sin cambio de franja no hay línea de franja.
    expect(linea(parte, "franja")).toBeUndefined();
  });

  it("TC-966 al cruzar un alba sale el texto exacto de Miki, hay que leerlo y resume el día que se cierra", () => {
    const T = config.reloj.tramosPorFranja;
    const base = conPrimera(nueva(), "campamento");
    const run: RunState = { ...base, reloj: 4 * T - 1, ultimaAcampada: 4 * T - 1 };
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    const r = applyAction(ctx, run, { type: "elegirParada", paradaId: l.paradaId });
    // De noche la marcha puede topar con un mal encuentro: entonces el día se cierra al resolverlo.
    if (!r.ok) throw new Error(r.message);
    if (r.run.fase === "malEncuentro") return;
    const parte = generarParte(ctx, run, r.run, r.eventos, {
      type: "elegirParada",
      paradaId: l.paradaId,
    });
    expect(TEXTO_NUEVO_DIA).toBe("Nuevo día, los enemigos son más poderosos");
    expect(linea(parte, "nuevo-dia")?.texto).toBe("Nuevo día, los enemigos son más poderosos");
    expect(parte?.modo).toBe("leer");
    expect(parte?.nuevoDia).toBe(true);
    expect(linea(parte, "dia-cerrado-1")?.texto).toContain(
      "El día 1 terminó con 0 batallas ganadas",
    );
    expect(linea(parte, "franja")?.texto).toContain("de noche a alba");
  });

  it("TC-966 el plazo vencido y la vigilia iniciada son partes que hay que leer", () => {
    const base = conPrimera(nueva(), "campamento");
    const plazo = config.reloj.plazo;
    const run: RunState = {
      ...base,
      reloj: plazo,
      ultimaAcampada: plazo - config.reloj.vigilia.tramos,
    };
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    const r = applyAction(ctx, run, { type: "elegirParada", paradaId: l.paradaId });
    if (!r.ok) throw new Error(r.message);
    if (r.run.fase === "malEncuentro") return;
    const parte = generarParte(ctx, run, r.run, r.eventos, {
      type: "elegirParada",
      paradaId: l.paradaId,
    });
    expect(r.eventos.some((e) => e.tipo === "plazoVencido")).toBe(true);
    expect(r.eventos.some((e) => e.tipo === "vigiliaIniciada")).toBe(true);
    expect(linea(parte, "plazo")?.texto).toContain("Plazo vencido");
    expect(linea(parte, "plazo")?.tono).toBe("malo");
    expect(linea(parte, "vigilia-inicio")?.texto).toContain(
      `más de ${config.reloj.vigilia.tramos} tramos sin acampar`,
    );
    expect(parte?.modo).toBe("leer");
  });

  it("TC-966 una opción con azar dice QUÉ salió y enseña la reliquia o la maldición que trae", () => {
    const vistos = new Set<boolean>();
    for (let seed = 1; seed < 4000 && vistos.size < 2; seed++) {
      const run = marchar(conPrimera(crear(seed), "encrucijada"));
      if (run.pendiente?.fase !== "encrucijada" || run.pendiente.encuentroId !== "cofre") continue;
      const { parte, ev } = parteDe(run, { type: "elegirOpcion", opcionId: "abrir" });
      const azar = ev.find((e) => e.tipo === "azarResuelto");
      if (azar?.tipo !== "azarResuelto") throw new Error("sin azarResuelto");
      vistos.add(azar.salio);
      const l = parte?.lineas.find((x) => x.clase === "azar");
      expect(parte?.titulo).toBe("El cofre sellado");
      expect(parte?.modo).toBe("leer");
      expect(l?.texto).toContain("La suerte decidió: salió «");
      const obtenida = ev.find((e) => e.tipo === "reliquiaObtenida");
      if (azar.salio) {
        expect(l?.texto).toContain("una maldición al azar");
        expect(l?.texto).toContain("30 % de probabilidad");
        if (obtenida?.tipo === "reliquiaObtenida") {
          expect(obtenida.clase).toBe("maldicion");
          expect(textos(parte)).toContain("Maldición recibida: ");
        }
      } else {
        expect(l?.texto).toContain("una reliquia al azar");
        expect(l?.texto).toContain("70 % de probabilidad");
        if (obtenida?.tipo === "reliquiaObtenida") {
          expect(obtenida.clase).toBe("reliquia");
          expect(textos(parte)).toContain("Reliquia obtenida: ");
        }
      }
    }
    expect(vistos.size).toBe(2);
  });

  it("TC-966 ramaDeAzar sigue la ruta del efecto, también anidada, y devuelve null si no es un azar", () => {
    const si = [{ kind: "provisiones", cantidad: 1 }] as const;
    const no = [{ kind: "azar", prob: 0.2, si: [{ kind: "reloj", tramos: 1 }], no: [] }] as const;
    const efectos = [
      { kind: "provisiones", cantidad: 3 },
      { kind: "azar", prob: 0.5, si, no },
    ] as const;
    expect(ramaDeAzar(efectos, "1", true)).toEqual(si);
    expect(ramaDeAzar(efectos, "1", false)).toEqual(no);
    expect(ramaDeAzar(efectos, "1.0", true)).toEqual([{ kind: "reloj", tramos: 1 }]);
    expect(ramaDeAzar(efectos, "1.0", false)).toEqual([]);
    expect(ramaDeAzar(efectos, "0", true)).toBeNull();
  });

  it("TC-966 una herida de encuentro enseña los PV antes → después de la unidad y obliga a leer; el rodeo, no", () => {
    const run = enEncuentro("puente_roto");
    const { parte, despues, ev } = parteDe(run, { type: "elegirOpcion", opcionId: "vadear" });
    const pv = ev.find((e) => e.tipo === "pvCambiados");
    if (pv?.tipo !== "pvCambiados") throw new Error("nadie herido");
    const antes = run.compania.find((u) => u.key === pv.unidad);
    const des = despues.compania.find((u) => u.key === pv.unidad);
    const l = linea(parte, `pv-${pv.unidad}`);
    expect(l?.texto).toContain(`${antes?.nombre}: PV ${antes?.pv} → ${des?.pv} de `);
    expect(l?.texto).toContain("por la herida");
    expect(l?.tono).toBe("malo");
    expect(l?.unidad).toBe(pv.unidad);
    expect(parte?.modo).toBe("leer");
    const rodeo = parteDe(run, { type: "elegirOpcion", opcionId: "rodeo" });
    expect(rodeo.parte?.modo).toBe("breve");
    expect(linea(rodeo.parte, "reloj")?.texto).toContain("(+2 tramos)");
  });

  it("TC-966 entrenar: provisiones antes → después con su causa y Experiencia antes → después sobre el umbral", () => {
    const run0 = marchar(conPrimera({ ...nueva(), provisiones: 100 }, "campamento"));
    const u = run0.compania[0];
    if (!u) throw new Error("sin compañía");
    const t = config.descansos.campamento.entrenar;
    const umbral = config.experiencia.umbrales["2"] ?? 0;
    const { parte } = parteDe(run0, { type: "campamento", accion: "entrenar", unidad: u.key });
    expect(parte?.titulo).toBe("Campamento");
    expect(linea(parte, "provisiones")?.texto).toBe(
      `Provisiones: 100 → ${100 - t.coste} (−${t.coste} por entrenar).`,
    );
    expect(linea(parte, `experiencia-${u.key}`)?.texto).toBe(
      `${u.nombre}: Experiencia 0 → ${t.experiencia}/${umbral} (+${t.experiencia}).`,
    );
    expect(parte?.modo).toBe("breve");
    // Con la experiencia justa, el parte anuncia el ascenso.
    const casi: RunState = {
      ...run0,
      compania: run0.compania.map((x) =>
        x.key === u.key ? { ...x, experiencia: umbral - t.experiencia } : x,
      ),
    };
    const sube = parteDe(casi, { type: "campamento", accion: "entrenar", unidad: u.key });
    expect(linea(sube.parte, `experiencia-${u.key}`)?.texto).toContain("¡Ascenso a rango 2!");
  });

  it("TC-966 [alternativo] una acción que no cambia nada no deja parte; la duración del breve crece con las líneas y tiene tope", () => {
    const run = marchar(conPrimera(nueva(), "campamento"));
    const r = applyAction(ctx, run, { type: "campamento", accion: "seguir" });
    if (!r.ok) throw new Error(r.message);
    expect(
      generarParte(ctx, run, r.run, r.eventos, { type: "campamento", accion: "seguir" }),
    ).toBeNull();
    expect(duracionParte(1)).toBeLessThan(duracionParte(3));
    expect(duracionParte(40)).toBe(12_000);
  });

  it("TC-966 parteDeDia: tras una batalla solo cuenta el cambio de día y las provisiones del día perfecto", () => {
    const run = nueva();
    const ev: RunEvent[] = [
      { tipo: "relojAvanzado", tramos: 2, reloj: 41, causa: "batalla" },
      { tipo: "diaCerrado", dia: 1, batallas: 2, bajas: 0, perfecto: true },
      { tipo: "provisionesCambiadas", cantidad: 5, provisiones: 80, causa: "diaPerfecto" },
    ];
    const p = parteDeDia(ctx, run, ev);
    expect(p?.modo).toBe("leer");
    // DEC-097: tras el aviso va el refuerzo real del día que empieza (con v1, solo el del presupuesto, DEC-072).
    expect(p?.lineas.map((l) => l.clase)).toEqual(["dia", "dia", "diaCerrado", "provisiones"]);
    expect(p?.lineas[0]?.texto).toBe(TEXTO_NUEVO_DIA);
    // Ola 7 (DEC-125): el porcentaje sale de rivales.escaladoPorDia.
    expect(p?.lineas[1]?.texto).toBe(
      `Día 2: los rivales llegan con un ${Math.round(ctx.config.rivales.escaladoPorDia * 100)} % más de presupuesto que el primer día.`,
    );
    expect(p?.lineas[2]?.texto).toContain("¡Día perfecto!");
    expect(p?.diaPerfecto).toBe(true);
    expect(p?.provisionesDiaPerfecto).toBe(5);
    expect(parteDeDia(ctx, run, ev.slice(0, 1))).toBeNull();
  });
});

describe("TC-966 A-04 consecuencias de la batalla y desglose de la recompensa", () => {
  const recompensa = {
    tipo: "recompensaBatalla",
    paradaId: "a1e1p0",
    tipoParada: "elite",
    base: 28,
    rapidez: 2,
    reliquias: 3,
    nocturno: 9,
    total: 42,
  } as const;

  it("TC-966 el desglose nombra tipo de parada, rapidez (con su regla), reliquias y botín nocturno", () => {
    const partes = desgloseRecompensa(config, recompensa);
    expect(partes.map((p) => p.id)).toEqual(["base", "rapidez", "reliquias", "nocturno"]);
    expect(partes.reduce((s, p) => s + p.cantidad, 0)).toBe(recompensa.total);
    expect(partes[0]?.etiqueta).toBe("élite +28");
    const e = config.economia;
    expect(partes[1]?.etiqueta).toBe(
      `rapidez +2 (máximo +${e.rapidezMax}: +1 por cada ${e.rapidezPaso} UT por debajo de ${e.rapidezUtReferencia})`,
    );
    expect(partes[3]?.etiqueta).toBe("botín nocturno +9");
    // Sin reliquias ni noche, esas partes no salen; la rapidez sale aunque sea 0.
    const simple = desgloseRecompensa(config, {
      ...recompensa,
      rapidez: 0,
      reliquias: 0,
      nocturno: 0,
      total: 28,
    });
    expect(simple.map((p) => p.id)).toEqual(["base", "rapidez"]);
  });

  it("TC-966 las líneas cuentan provisiones con desglose, cura de jefe, maldición retirada, plazo, vigilia y alba", () => {
    const run = nueva();
    const u = run.compania[0];
    const maldicion = config.reliquias.lista.find((r) => r.clase === "maldicion");
    if (!u || !maldicion) throw new Error("faltan datos");
    const ev: RunEvent[] = [
      { tipo: "relojAvanzado", tramos: 3, reloj: 43, causa: "batalla" },
      { tipo: "plazoVencido", reloj: 43 },
      { tipo: "vigiliaIniciada", reloj: 43 },
      { tipo: "unidadCaida", unidad: u.key, pv: 50, malherida: true },
      { ...recompensa, tipoParada: "jefe" },
      { tipo: "provisionesCambiadas", cantidad: 42, provisiones: 112, causa: "batalla" },
      { tipo: "pvCambiados", unidad: u.key, delta: 60, pv: 110, causa: "cura" },
      { tipo: "reliquiaPerdida", reliquiaId: maldicion.id, causa: "jefe" },
      { tipo: "diaCerrado", dia: 1, batallas: 1, bajas: 1, perfecto: false },
    ];
    const lineas = lineasTrasBatalla(ctx, run, ev, (k) => (k === u.key ? u.nombre : k));
    const de = (id: string) => lineas.find((l) => l.testid === id)?.t ?? "";
    expect(de("senda-tras-provisiones")).toContain(
      "Provisiones +42 (ahora 112): jefe +28 · rapidez +2",
    );
    expect(de("senda-tras-provisiones")).toContain("reliquias +3 · botín nocturno +9.");
    expect(de("senda-tras-cura")).toBe(`Cura por vencer al jefe: ${u.nombre} +60 PV.`);
    expect(de(`senda-tras-reliquia-perdida-${maldicion.id}`)).toBe(
      `Maldición retirada por vencer al jefe: ${maldicion.name}.`,
    );
    expect(de("senda-tras-plazo")).toContain("ha vencido el plazo");
    expect(de("senda-tras-vigilia")).toContain("ha empezado la vigilia");
    expect(de("senda-tras-dia-cerrado-1")).toContain(TEXTO_NUEVO_DIA);
    expect(de(`senda-tras-caida-${u.key}`)).toContain("había entrado malherida");
  });

  it("TC-966 [alternativo] una crónica antigua sin recompensaBatalla deja la línea de provisiones sin desglose", () => {
    const lineas = lineasTrasBatalla(
      ctx,
      nueva(),
      [{ tipo: "provisionesCambiadas", cantidad: 18, provisiones: 88, causa: "batalla" }],
      (k) => k,
    );
    expect(lineas).toHaveLength(1);
    expect(lineas[0]?.t).toBe("Provisiones +18 (ahora 88).");
  });
});

describe("TC-966 A-07 derrota explicada", () => {
  const run = nueva();
  const paradaId = arrivals(ctx, run)[0]?.paradaId ?? "";
  const parada = run.paradas[paradaId];
  const resuelta = (motivo: "derrota" | "empate" | "atascada" | "victoria"): RunEvent => ({
    tipo: "batallaResuelta",
    paradaId,
    ganada: motivo === "victoria",
    motivo,
    ut: 30,
    rival: "Patrulla de la Marca",
    masValiosa: null,
    reloj: 0,
    luz: "crepusculo",
    tramos: 0,
    asaltos: 1,
    plantillaId: "x",
    unidadesRival: 3,
    participantes: [],
  });

  it("TC-966 derrota: «La senda termina aquí: caíste ante X en la etapa N del acto M»", () => {
    const d = explicacionDerrota({ ...run, cronica: [...run.cronica, resuelta("derrota")] });
    expect(d?.titulo).toBe("Derrota");
    expect(d?.texto).toBe(
      `La senda termina aquí: caíste ante Patrulla de la Marca en la etapa ${parada?.etapa} del acto ${parada?.acto}.`,
    );
    expect(d?.nota).toBe("");
    expect(d?.resumen).toBe(
      `Derrota: caíste ante Patrulla de la Marca en la etapa ${parada?.etapa} del acto ${parada?.acto}.`,
    );
  });

  it("TC-966 [alternativo] el empate y la batalla atascada cuentan como derrota y lo dicen", () => {
    const e = explicacionDerrota(run, [resuelta("empate")]);
    expect(e?.titulo).toBe("Empate: cuenta como derrota");
    expect(e?.texto).toContain("empataste con Patrulla de la Marca en la etapa");
    expect(e?.nota).toContain("un empate termina la senda igual que una derrota");
    expect(e?.resumen).toContain("Empate, que cuenta como derrota: empataste con");
    const a = explicacionDerrota(run, [resuelta("atascada")]);
    expect(a?.titulo).toBe("Batalla atascada: cuenta como derrota");
    expect(a?.texto).toContain("se atascó sin vencedor");
    expect(explicacionDerrota(run, [resuelta("victoria")])).toBeNull();
    expect(explicacionDerrota(run, [])).toBeNull();
  });
});

describe("TC-966 A-10 ayuda con las cifras de la configuración", () => {
  const ctxAyuda = { config, utPorTramo: utPerStretch(ctx, nueva()) };

  it("TC-966 con la configuración real, los textos citan sus cifras (15 UT por tramo, no 10)", () => {
    const r = config.reloj;
    expect(ayudaDe("ui.tiempo.ut", ctxAyuda).texto).toContain(
      `Cada ${r.utPorTramo} UT de batalla gastan un tramo`,
    );
    expect(r.utPorTramo).toBe(15);
    expect(ayudaDe("ui.tiempo.tramo", ctxAyuda).texto).toBe(
      `Unidad del reloj de la senda: ${r.tramosPorFranja} por franja, ${r.tramosPorFranja * 4} por día. Marchar, descansar y combatir los gastan.`,
    );
    expect(ayudaDe("ui.tiempo.vigilia", ctxAyuda).texto).toContain(
      `si pasan de ${r.vigilia.tramos},`,
    );
    expect(ayudaDe("ui.recurso.cicatriz", ctxAyuda).texto).toContain(
      `Con ${config.caidas.maxCicatrices} cicatrices, si vuelve a caer malherida, muere.`,
    );
    expect(ayudaDe("ui.tiempo.noche", ctxAyuda).texto).toMatch(
      new RegExp(`^${r.tramosPorFranja} tramos;`),
    );
  });

  it("TC-966 al cambiar la configuración cambian los textos: nada está escrito a mano", () => {
    const otra: SendaConfig = {
      ...config,
      reloj: {
        ...config.reloj,
        tramosPorFranja: 7,
        utPorTramo: 22,
        vigilia: { ...config.reloj.vigilia, tramos: 33 },
      },
      caidas: { ...config.caidas, maxCicatrices: 4, umbralMalherida: 0.3 },
    };
    const c = { config: otra };
    expect(ayudaDe("ui.tiempo.ut", c).texto).toContain("Cada 22 UT de batalla gastan un tramo");
    expect(ayudaDe("ui.tiempo.tramo", c).texto).toContain("7 por franja, 28 por día");
    expect(ayudaDe("ui.tiempo.vigilia", c).texto).toContain("si pasan de 33,");
    expect(ayudaDe("ui.recurso.cicatriz", c).texto).toContain("Con 4 cicatrices");
    expect(ayudaDe("ui.recurso.herida", c).texto).toContain("Menos del 30 % de sus PV");
    expect(ayudaDe("ui.tiempo.alba", c).texto).toContain("7 tramos");
    // Una reliquia de tiempo cambia las UT por tramo efectivas: manda `utPorTramo`.
    expect(ayudaDe("ui.tiempo.ut", { config: otra, utPorTramo: 9 }).texto).toContain("Cada 9 UT");
  });

  it("TC-966 [alternativo] sin configuración (fuera de una senda) los textos no llevan cifras de reglas", () => {
    for (const id of IDS_CON_CIFRAS) {
      expect(AYUDA[id], id).toBeDefined();
      expect(ayudaDe(id).texto, id).toBe(AYUDA[id]?.texto);
      expect(ayudaDe(id).texto, id).not.toMatch(/\d/);
      expect(ayudaDe(id, ctxAyuda).texto.length, id).toBeGreaterThan(0);
    }
    // Las reglas falsas o frágiles ya no están escritas en la tabla.
    const todo = Object.values(AYUDA)
      .map((e) => e.texto)
      .join("\n");
    for (const mal of ["Cada 10 UT", "a los 40", "la tercera es la muerte", "10 por franja"])
      expect(todo).not.toContain(mal);
    // Un id sin cifras no cambia con el contexto.
    expect(ayudaDe("ui.attr.fue", ctxAyuda)).toBe(AYUDA["ui.attr.fue"]);
  });
});

describe("TC-966 P-04 experiencia final en las decisiones", () => {
  const t = config.descansos.campamento.entrenar;
  const umbral = config.experiencia.umbrales["2"] ?? 0;
  const campamento = (exp: number): RunState => {
    const base = nueva();
    const u = base.compania[0];
    if (!u) throw new Error("sin compañía");
    return marchar(
      conPrimera(
        {
          ...base,
          provisiones: 100,
          compania: base.compania.map((x) => (x.key === u.key ? { ...x, experiencia: exp } : x)),
        },
        "campamento",
      ),
    );
  };

  it("TC-966 entrenar sin ascender: «acumulada + ganada → total/umbral · no asciende todavía (faltan N)»", () => {
    const run = campamento(5);
    const u = run.compania[0]?.key ?? "";
    const p = experienciaFinal(ctx, run, { type: "campamento", accion: "entrenar", unidad: u }, u);
    if (!p) throw new Error("sin previsión");
    expect(textoExperienciaFinal(p)).toBe(
      `5 + ${t.experiencia} → ${5 + t.experiencia}/${umbral} · no asciende todavía (faltan ${umbral - 5 - t.experiencia})`,
    );
  });

  it("TC-966 entrenar ascendiendo: «… → umbral/umbral · ¡Ascenso a rango 2!», también en «qué pasaría»", () => {
    const run = campamento(umbral - t.experiencia);
    const u = run.compania[0]?.key ?? "";
    const accion = { type: "campamento", accion: "entrenar", unidad: u } as const;
    const p = experienciaFinal(ctx, run, accion, u);
    if (!p) throw new Error("sin previsión");
    expect(textoExperienciaFinal(p)).toBe(
      `${umbral - t.experiencia} + ${t.experiencia} → ${umbral}/${umbral} · ¡Ascenso a rango 2!`,
    );
    const qp = quePasaria(ctx, run, accion);
    if (!qp.ok) throw new Error(qp.code);
    expect(qp.unidades.find((x) => x.key === u)?.experiencia).toEqual(p);
  });

  it("TC-966 [alternativo] una opción de encuentro con coste da su experiencia; otra unidad o una acción inválida, null", () => {
    const run = enEncuentro("entrenamiento_alba", (r) => ({ ...r, provisiones: 100 }));
    const u = run.compania[0]?.key ?? "";
    const otra = run.compania[1]?.key ?? "";
    const accion = { type: "elegirOpcion", opcionId: "entrenar", unidad: u } as const;
    const p = experienciaFinal(ctx, run, accion, u);
    expect(p).toMatchObject({ antes: 0, ganada: 10, despues: 10, umbral, asciende: false });
    expect(experienciaFinal(ctx, run, accion, otra)).toBeNull();
    expect(experienciaFinal(ctx, run, { ...accion, unidad: "u99" }, "u99")).toBeNull();
  });
});
