// Ola 3, carril C (R2, parte 2): marcha nocturna y malos encuentros, acampar al raso, quitar aflicciones y
// maldiciones en el mercado, pantalla previa de élite y de jefe, y día perfecto (DEC-054, DEC-065, DEC-059,
// DEC-060, DEC-061; HU-046, HU-047, HU-048). Lo esperado se lee del núcleo y de la configuración. v2 (ESP-012):
// reloj en tramos, refuerzos del plazo en unidades y confirmación de la marcha nocturna.
import { arrivals, restOptions, runScore } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  afliccionDePrueba,
  aplicar,
  conAfliccion,
  conPrimeraParada,
  continuar,
  deNoche,
  elegirParada,
  enMalEncuentro,
  enParada,
  herida,
  inyectar,
  leerGuardado,
  marchar,
  marcharA,
  nueva,
  plazoVencido,
  reemplazar,
  relojDe,
  sendaCtx,
  sinMalosEncuentros,
} from "./senda-fixtures";
import { verArticulo } from "./cartucho-b";

test.describe("La Senda R2: la noche, los malos encuentros y el día perfecto", () => {
  test("TC-518 marcha nocturna: el mapa enseña el riesgo y el mal encuentro aplica su efecto y llega a la parada", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // El riesgo de cada marcha nocturna se ve en el mapa antes de elegirla.
    const noche = deNoche();
    const llegadas = arrivals(ctx, noche);
    await inyectar(page, noche);
    await continuar(page);
    for (const l of llegadas.filter((x) => x.riesgo > 0)) {
      await elegirParada(page, l.paradaId);
      await expect(page.getByTestId(`senda-llegada-riesgo-${l.paradaId}`)).toContainText(
        `${Math.round(l.riesgo * 100)} %`,
      );
    }
    expect(llegadas.some((l) => l.riesgo > 0)).toBe(true);
    await evidencia(page, "riesgo-de-la-marcha-nocturna");

    // v2: pulsar una parada con riesgo pide confirmar la marcha nocturna; «Esperar» no marcha.
    const arriesgada = llegadas.find((x) => x.riesgo > 0);
    if (!arriesgada) throw new Error("sin marcha con riesgo");
    await marcharA(page, arriesgada.paradaId);
    const dialogo = page.getByTestId("senda-marcha-noche");
    await expect(dialogo).toHaveAttribute("data-parada", arriesgada.paradaId);
    await expect(dialogo).toContainText(`${Math.round(arriesgada.riesgo * 100)} %`);
    await evidencia(page, "confirmar-la-marcha-nocturna");
    await page.getByTestId("senda-marcha-noche-cancelar").click();
    await expect(dialogo).toHaveCount(0);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    expect((await leerGuardado(page)).reloj).toBe(noche.reloj);

    const run = enMalEncuentro("marcha");
    const p = run.pendiente;
    if (p?.fase !== "malEncuentro") throw new Error(`fase ${run.fase}`);
    const opcion = p.opciones.find((o) => o.disponible && !o.pideUnidad);
    if (!opcion) throw new Error("sin opción disponible");
    const esperado = aplicar(run, { type: "elegirOpcion", opcionId: opcion.id });
    await reemplazar(page, run);
    await continuar(page);
    const pantalla = page.getByTestId("senda-mal-encuentro");
    await expect(pantalla).toHaveAttribute("data-origen", "marcha");
    await expect(pantalla).toHaveAttribute("data-encuentro", p.encuentroId);
    await expect(page.getByTestId("senda-encuentro-texto")).toHaveText(p.texto);
    if (p.unidadAzar) {
      const nombre = run.compania.find((u) => u.key === p.unidadAzar)?.nombre ?? "";
      await expect(page.getByTestId("senda-mal-encuentro-unidad")).toContainText(nombre);
    }
    for (const o of p.opciones)
      await expect(page.getByTestId(`senda-opcion-ficha-${o.id}`)).toBeVisible();
    await evidencia(page, "mal-encuentro-de-marcha");
    await page.getByTestId(`senda-opcion-${opcion.id}`).click();
    await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("malEncuentro");
    const g = await leerGuardado(page);
    expect(g.visitadas.at(-1)).toBe(p.destino);
    expect(g.reloj).toBe(esperado.reloj);
    expect(g.provisiones).toBe(esperado.provisiones);
    expect(g.compania.map((u) => [u.key, u.pv, u.aflicciones.length])).toEqual(
      esperado.compania.map((u) => [u.key, u.pv, u.aflicciones.length]),
    );
    expect(g.modificadorSiguiente).toBe(esperado.modificadorSiguiente);
    await evidencia(page, "en-la-parada-de-destino");
  });

  test("TC-519 [alternativo] en un mal encuentro, la opción impagable está desactivada y la otra se puede elegir", async ({
    page,
    evidencia,
  }) => {
    const run = enMalEncuentro(
      "marcha",
      (r) =>
        r.pendiente?.fase === "malEncuentro" &&
        r.pendiente.opciones.some((o) => o.coste.provisiones > 0),
      (r) => ({ ...r, provisiones: 0 }),
    );
    const p = run.pendiente;
    if (p?.fase !== "malEncuentro") throw new Error(`fase ${run.fase}`);
    const cara = p.opciones.find((o) => o.coste.provisiones > 0);
    const otra = p.opciones.find((o) => o.disponible);
    if (!cara || !otra) throw new Error("opciones inesperadas");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId(`senda-opcion-${cara.id}`)).toBeDisabled();
    await expect(page.getByTestId(`senda-opcion-motivo-${cara.id}`)).toHaveAttribute(
      "data-motivo",
      "PROVISIONES_INSUFICIENTES",
    );
    await expect(page.getByTestId(`senda-opcion-${otra.id}`)).toBeEnabled();
    await evidencia(page, "opcion-impagable-desactivada");
    await page.getByTestId(`senda-opcion-${otra.id}`).click();
    if (otra.pideUnidad) await page.getByTestId(`senda-opcion-${otra.id}-unidad-u1`).click();
    await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("malEncuentro");
    expect((await leerGuardado(page)).visitadas.at(-1)).toBe(p.destino);
    await evidencia(page, "la-otra-opcion-elegida");
  });

  test("TC-520 acampar al raso: la pantalla de descansar enseña el riesgo y, tras el mal encuentro, se vuelve al mapa con el descanso hecho", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const noche = deNoche();
    await inyectar(page, noche);
    await continuar(page);
    await page.getByTestId("senda-descansar").click();
    for (const o of restOptions(ctx, noche)) {
      if (o.riesgo > 0)
        await expect(page.getByTestId(`senda-descanso-riesgo-${o.descanso}`)).toContainText(
          `${Math.round(o.riesgo * 100)} %`,
        );
      else await expect(page.getByTestId(`senda-descanso-riesgo-${o.descanso}`)).toHaveCount(0);
    }
    expect(restOptions(ctx, noche).some((o) => o.riesgo > 0)).toBe(true);
    await evidencia(page, "riesgo-de-acampar-al-raso");

    const run = enMalEncuentro("acampada");
    const p = run.pendiente;
    if (p?.fase !== "malEncuentro") throw new Error(`fase ${run.fase}`);
    const opcion = p.opciones.find((o) => o.disponible && !o.pideUnidad);
    if (!opcion) throw new Error("sin opción disponible");
    const esperado = aplicar(run, { type: "elegirOpcion", opcionId: opcion.id });
    await reemplazar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-mal-encuentro")).toHaveAttribute(
      "data-origen",
      "acampada",
    );
    await evidencia(page, "mal-encuentro-de-acampada");
    await page.getByTestId(`senda-opcion-${opcion.id}`).click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    const g = await leerGuardado(page);
    expect(g.fase).toBe("mapa");
    expect(g.reloj).toBe(esperado.reloj);
    expect(g.descansoUsado).toBe(true);
    expect(g.ultimaAcampada).toBe(esperado.ultimaAcampada);
    await expect(page.getByTestId("senda-descansar")).toBeDisabled();
    await evidencia(page, "de-vuelta-en-el-mapa-con-el-descanso-hecho");
  });

  test("TC-521 mercado: tras pagar, la aflicción desaparece de la ficha y la maldición de la cabecera", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const afl = afliccionDePrueba();
    const maldicion = ctx.config.reliquias.lista.find((r) => r.clase === "maldicion");
    if (!maldicion) throw new Error("sin maldiciones");
    const base = { ...conAfliccion(herida()), reliquias: [maldicion.id] };
    const tanteo = enParada("mercado", base);
    if (tanteo.pendiente?.fase !== "mercado") throw new Error(`fase ${tanteo.fase}`);
    const total = tanteo.pendiente.articulos.reduce((s, a) => s + a.coste.provisiones, 0);
    const run = enParada("mercado", { ...base, provisiones: total });
    const p = run.pendiente;
    if (p?.fase !== "mercado") throw new Error(`fase ${run.fase}`);
    const precio = (tipo: string) =>
      p.articulos.find((a) => a.tipo === tipo)?.coste.provisiones ?? 0;
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId(`senda-reliquia-${maldicion.id}`)).toBeVisible();
    await page.getByTestId("senda-ficha-abrir-u1").click();
    await expect(page.getByTestId(`senda-ficha-afliccion-${afl.id}`)).toBeVisible();
    await page.getByTestId("senda-ficha-cerrar").click();
    await evidencia(page, "mercado-con-afliccion-y-maldicion");

    // EXP-CARTUCHO (DEC-088): elegir el objetivo compra al momento, sin cesta.
    await verArticulo(page, "quitarAfliccion");
    await page.getByTestId("senda-comprar-quitarAfliccion").click();
    await page.getByTestId(`senda-comprar-quitarAfliccion-u1-${afl.id}`).click();
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(total - precio("quitarAfliccion")),
    );
    await page.getByTestId("senda-ficha-abrir-u1").click();
    await expect(page.getByTestId(`senda-ficha-afliccion-${afl.id}`)).toHaveCount(0);
    await page.getByTestId("senda-ficha-cerrar").click();
    await evidencia(page, "afliccion-quitada");

    await verArticulo(page, "quitarMaldicion");
    await page.getByTestId("senda-comprar-quitarMaldicion").click();
    await page.getByTestId(`senda-comprar-quitarMaldicion-${maldicion.id}`).click();
    await expect(page.getByTestId(`senda-reliquia-${maldicion.id}`)).toHaveCount(0);
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(total - precio("quitarAfliccion") - precio("quitarMaldicion")),
    );
    expect((await leerGuardado(page)).reliquias).not.toContain(maldicion.id);
    await evidencia(page, "maldicion-quitada");
  });

  test("TC-527 pantalla previa de élite y de jefe: rival, perfil, modificador, luz y ajustes, y refuerzos del plazo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const mod = ctx.config.modificadores[0];
    if (!mod) throw new Error("sin modificadores");
    let primera = true;
    for (const tipo of ["elite", "jefe"] as const) {
      // De noche y con el plazo vencido; el modificador lo fija un encuentro anterior.
      const base = {
        ...sinMalosEncuentros(plazoVencido(nueva())),
        modificadorSiguiente: mod.id,
      };
      const run = marchar(conPrimeraParada(tipo, base));
      const p = run.pendiente;
      if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
      if (primera) await inyectar(page, run);
      else await reemplazar(page, run);
      primera = false;
      await continuar(page);
      const d = page.getByTestId("senda-despliegue");
      await expect(d).toHaveAttribute("data-tipo", tipo);
      await expect(d).toContainText(p.rival.name);
      await expect(page.getByTestId("senda-rival")).toHaveAttribute(
        "data-perfil",
        p.rival.profileId,
      );
      await expect(page.getByTestId("senda-modificador")).toHaveAttribute(
        "data-modificador",
        p.modificador ?? "",
      );
      if (p.modificador)
        await expect(page.getByTestId("senda-modificador")).toContainText(mod.name);
      await expect(page.getByTestId("senda-batalla-luz")).toHaveAttribute("data-luz", p.luz);
      const unidadesRival = p.rival.asaltos[p.asalto - 1]?.units ?? [];
      await expect(page.getByTestId("senda-rival-numero")).toHaveAttribute(
        "data-unidades",
        String(unidadesRival.length),
      );
      for (let i = 0; i < unidadesRival.length; i++)
        await expect(page.getByTestId(`senda-ajustes-rival-${i}`)).toHaveAttribute(
          "data-ajustes",
          String(p.ajustesRival[i]?.length ?? 0),
        );
      for (const u of run.compania)
        await expect(page.getByTestId(`senda-ajustes-${u.key}`)).toHaveAttribute(
          "data-ajustes",
          String(p.ajustes[u.key]?.length ?? 0),
        );
      const refuerzos = p.rival.refuerzosPlazo;
      expect(refuerzos).toBeGreaterThan(0);
      await expect(page.getByTestId("senda-aviso-recargo")).toHaveAttribute(
        "data-refuerzos",
        String(refuerzos),
      );
      await expect(page.getByTestId("senda-aviso-recargo")).toContainText(
        `el rival trae ${refuerzos} ${refuerzos === 1 ? "refuerzo" : "refuerzos"}`,
      );
      await evidencia(page, `antes-de-${tipo}`);
    }
  });

  test("TC-528 día perfecto: al cruzar el alba con el día en condiciones aparece el aviso y suben las provisiones", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const cfg = ctx.config.reloj;
    // Un tramo antes del alba del día 2, con el día 1 en condiciones de ser perfecto y sin malos encuentros.
    const alba2 = relojDe("alba", 1, 2);
    const reloj = alba2 - 1;
    const base = nueva();
    const run = sinMalosEncuentros({
      ...base,
      reloj,
      ultimaAcampada: reloj,
      diaEnCurso: { dia: 1, batallas: cfg.diaPerfecto.batallas, bajas: 0 },
    });
    const destino = arrivals(ctx, run)[0];
    if (!destino) throw new Error("sin llegadas");
    expect(destino.reloj).toBeGreaterThanOrEqual(alba2);
    const esperado = aplicar(run, { type: "elegirParada", paradaId: destino.paradaId });
    expect(esperado.diasPerfectos).toBe(1);
    await inyectar(page, run);
    await continuar(page);
    await evidencia(page, "antes-del-alba");
    await marcharA(page, destino.paradaId);
    // La marcha empieza de noche: si tiene riesgo, se confirma.
    if (destino.riesgo > 0) await page.getByTestId("senda-marcha-noche-confirmar").click();
    const aviso = page.getByTestId("senda-dia-cerrado");
    await expect(aviso).toHaveAttribute("data-perfecto", "true");
    await expect(aviso).toHaveAttribute("data-provisiones", String(cfg.diaPerfecto.provisiones));
    await expect(page.getByTestId("senda-dia-perfecto-provisiones")).toBeVisible();
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(esperado.provisiones),
    );
    expect(esperado.provisiones).toBeGreaterThan(run.provisiones);
    await evidencia(page, "aviso-de-dia-perfecto");
    await page.getByTestId("senda-parte-cerrar").click(); // A-03: el aviso del día va en el parte
    await expect(aviso).toHaveCount(0);

    // El fin de la senda muestra los días perfectos y si fue senda perfecta.
    const score = runScore(ctx, aplicar(esperado, { type: "abandonar" }));
    await page.getByTestId("senda-abandonar").click();
    await page.getByTestId("senda-abandonar-confirmar").click();
    const dias = page.getByTestId("senda-fin-dias");
    await expect(dias).toHaveAttribute("data-perfectos", String(score.diasPerfectos));
    await expect(dias).toHaveAttribute("data-cerrados", String(esperado.diasCerrados));
    await expect(page.getByTestId("senda-no-perfecta")).toBeVisible();
    await evidencia(page, "fin-con-los-dias-perfectos");
  });
});
