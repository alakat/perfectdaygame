// Ola 3, carril C (R2, parte 1): mapa ramificado de tres actos, campamento, varios días, mercado y encrucijada
// (DEC-054, DEC-065, DEC-060, DEC-061; HU-042, HU-044, HU-045). Lo esperado se lee del núcleo y de la
// configuración: ningún número de balance escrito aquí. v2 (ESP-012): reloj en franjas y tramos.
import {
  arrivals,
  clockParts,
  deadline,
  legalActions,
  slotAt,
  type Franja,
  type RunState,
} from "../../packages/senda/src/index";
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import {
  aplicar,
  companiaLlena,
  conAfliccion,
  continuar,
  elegirParada,
  enEncuentro,
  enMapaA,
  enParada,
  herida,
  inyectar,
  leerGuardado,
  marcharA,
  nueva,
  reemplazar,
  relojDe,
  sendaCtx,
  sinDesplazamientoHorizontal,
  trasLaPrimeraParada,
} from "./senda-fixtures";
import { verArticulo } from "./cartucho-b";

/** La cabecera muestra el día, la franja y el tramo de `reloj` según clockParts. */
async function cabeceraEn(page: Page, reloj: number): Promise<void> {
  const { dia, franja, tramo } = clockParts(sendaCtx().config, reloj);
  const r = page.getByTestId("senda-reloj");
  await expect(r).toHaveAttribute("data-reloj", String(reloj));
  await expect(r).toHaveAttribute("data-dia", String(dia));
  await expect(r).toHaveAttribute("data-franja", franja);
  await expect(r).toHaveAttribute("data-tramo", String(tramo));
}

/** Senda al inicio con al menos dos paradas elegibles de llegada distinta (se busca la semilla). */
function dosLlegadasDistintas(): RunState {
  const ctx = sendaCtx();
  for (let seed = 1; seed < 400; seed++) {
    const run = nueva(seed);
    const ll = arrivals(ctx, run);
    if (ll.length >= 2 && new Set(ll.map((l) => l.reloj)).size >= 2) return run;
  }
  throw new Error("ninguna semilla da dos llegadas distintas");
}

/** Senda en el mapa tras la primera parada (etapa 1) y sus caminos a la etapa 2. */
test.describe("La Senda R2: mapa, campamento, días, mercado y encrucijada", () => {
  test("TC-506 mapa ramificado: todo el acto, dos llegadas distintas y avanzar por un camino", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = dosLlegadasDistintas();
    const llegadas = arrivals(ctx, run);
    await inyectar(page, run);
    await continuar(page);
    const acto1 = Object.values(run.paradas).filter((p) => p.acto === 1);
    await expect(page.getByTestId("senda-acto")).toHaveText(ctx.config.actos[0]?.name ?? "");
    // Todo el acto: un nodo del grafo por parada, con su tipo (R2: la lista textual de etapas desaparece).
    for (const p of acto1) {
      await expect(page.getByTestId(`senda-nodo-${p.id}`)).toHaveAttribute("data-tipo", p.tipo);
    }
    // Los caminos llevan la duración de su marcha.
    for (const p of acto1)
      for (const c of p.siguientes)
        await expect(page.getByTestId(`senda-camino-${p.id}-${c.a}`)).toHaveAttribute(
          "data-tramos",
          String(c.tramos),
        );
    // Dos elegibles con llegadas distintas: cada una enseña la suya.
    const [a, b] = llegadas;
    if (!a || !b) throw new Error("hacen falta dos llegadas");
    for (const l of llegadas) {
      await elegirParada(page, l.paradaId);
      const ll = page.getByTestId(`senda-llegada-${l.paradaId}`);
      await expect(ll).toHaveAttribute("data-reloj", String(l.reloj));
      await expect(ll).toHaveAttribute("data-franja", l.franja);
      await expect(ll).toHaveAttribute("data-luz", l.luz);
      await expect(page.getByTestId(`senda-nodo-${l.paradaId}`)).toHaveAttribute(
        "data-estado",
        "elegible",
      );
    }
    const distintas = llegadas.filter((l) => l.reloj !== a.reloj);
    expect(distintas.length).toBeGreaterThan(0);
    await evidencia(page, "acto-entero-con-dos-llegadas");

    // Tras la primera parada, el mapa ofrece sus caminos a la etapa 2 y se avanza por uno.
    const tras = trasLaPrimeraParada(run);
    const siguientes = arrivals(ctx, tras);
    const destino = siguientes[siguientes.length - 1];
    if (!destino) throw new Error("sin caminos");
    await reemplazar(page, tras);
    await continuar(page);
    await expect(page.getByTestId(`senda-nodo-${tras.visitadas[0] ?? ""}`)).toHaveAttribute(
      "data-estado",
      "actual",
    );
    for (const l of siguientes)
      await expect(page.getByTestId(`senda-nodo-${l.paradaId}`)).toHaveAttribute(
        "data-estado",
        "elegible",
      );
    await evidencia(page, "caminos-desde-la-primera-parada");
    // El nodo elegible del grafo se pulsa para seleccionarlo y «Marchar» confirma.
    await expect(page.getByTestId(`senda-nodo-${destino.paradaId}`)).toHaveAttribute(
      "role",
      "button",
    );
    await marcharA(page, destino.paradaId);
    await expect
      .poll(async () => (await leerGuardado(page)).visitadas.at(-1))
      .toBe(destino.paradaId);
    const g = await leerGuardado(page);
    expect(g.reloj).toBe(destino.reloj);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await evidencia(page, "parada-alcanzada-por-el-camino");
  });

  test("TC-507 [alternativo] una parada no conectada no se puede elegir y explica por qué", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // Se busca una senda en la que, tras la primera parada, alguna de la etapa 2 no tenga camino.
    let run: RunState | null = null;
    let suelta: string | null = null;
    for (let seed = 1; seed < 400 && !suelta; seed++) {
      const r = trasLaPrimeraParada(nueva(seed));
      const ok = new Set(arrivals(ctx, r).map((l) => l.paradaId));
      const x = Object.values(r.paradas).find(
        (p) => p.acto === 1 && p.etapa === 2 && !ok.has(p.id),
      );
      if (x) {
        run = r;
        suelta = x.id;
      }
    }
    if (!run || !suelta) throw new Error("no hay ninguna parada sin camino");
    await inyectar(page, run);
    await continuar(page);
    const boton = page.getByTestId(`senda-nodo-${suelta}`);
    await expect(boton).not.toHaveAttribute("data-estado", "elegible");
    await elegirParada(page, suelta);
    await expect(page.getByTestId(`senda-parada-motivo-${suelta}`)).toContainText("No hay camino");
    await expect(page.getByTestId(`senda-llegada-${suelta}`)).toHaveCount(0);
    await expect(page.getByTestId("senda-marchar")).toHaveCount(0);
    await evidencia(page, "parada-sin-camino-desactivada");
    // Las de etapas lejanas también explican por qué.
    const lejana = Object.values(run.paradas).find((p) => p.acto === 1 && p.etapa === 4);
    if (lejana) {
      await elegirParada(page, lejana.id);
      await expect(page.getByTestId(`senda-parada-motivo-${lejana.id}`)).toContainText("Aún no");
    }
    // Seleccionarla no marcha: la senda guardada no cambia.
    await boton.click();
    expect((await leerGuardado(page)).visitadas).toEqual(run.visitadas);
    await evidencia(page, "senda-sin-cambios");
  });

  test("TC-508 campamento: acampar muestra su coste y su cura, avanza el reloj y quita una aflicción", async ({
    page,
    evidencia,
  }) => {
    const run = enParada("campamento", conAfliccion(herida()));
    const p = run.pendiente;
    if (p?.fase !== "campamento") throw new Error(`fase ${run.fase}`);
    const acampada = p.descansos.find((d) => d.descanso !== "alto" && !d.comoAlto);
    if (!acampada) throw new Error("sin acampada larga");
    const esperado = aplicar(run, { type: "campamento", accion: acampada.descanso });
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-campamento")).toBeVisible();
    const ficha = page.getByTestId(`senda-campamento-ficha-${acampada.descanso}`);
    await expect(ficha).toHaveAttribute("data-coste", String(acampada.coste.provisiones));
    await expect(ficha).toHaveAttribute("data-hasta", String(acampada.hasta));
    await expect(ficha).toHaveAttribute("data-cura", String(acampada.cura));
    await expect(ficha).toHaveAttribute("data-tramos", String(acampada.coste.tramos));
    await expect(ficha).toHaveAttribute("data-riesgo", "0");
    await expect(page.getByTestId(`senda-campamento-quita-${acampada.descanso}`)).toBeVisible();
    await expect(page.getByTestId("senda-aflicciones-u1")).toBeVisible();
    await evidencia(page, "campamento-con-sus-descansos");

    await page.getByTestId(`senda-campamento-${acampada.descanso}`).click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await cabeceraEn(page, esperado.reloj);
    expect(esperado.reloj).toBe(acampada.hasta);
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(esperado.provisiones),
    );
    for (const u of esperado.compania)
      await expect(page.getByTestId(`senda-unidad-${u.key}`)).toHaveAttribute(
        "data-pv",
        String(u.pv),
      );
    // La aflicción de u1 ya no está.
    expect(esperado.compania.find((u) => u.key === "u1")?.aflicciones).toHaveLength(0);
    await expect(page.getByTestId("senda-aflicciones-u1")).toHaveCount(0);
    await page.getByTestId("senda-ficha-abrir-u1").click();
    await expect(page.getByTestId("senda-ficha-sin-aflicciones")).toBeVisible();
    await evidencia(page, "tras-acampar-sin-afliccion");
  });

  test("TC-509 [alternativo] entrenar exige elegir unidad y «Seguir de largo» no gasta tramos ni provisiones", async ({
    page,
    evidencia,
  }) => {
    const run = enParada("campamento");
    const p = run.pendiente;
    if (p?.fase !== "campamento") throw new Error(`fase ${run.fase}`);
    await inyectar(page, run);
    await continuar(page);
    const antes = await leerGuardado(page);
    await page.getByTestId("senda-campamento-entrenar").click();
    await expect(page.getByTestId("senda-campamento-entrenar-unidad-elegir")).toBeVisible();
    // Pulsar «Entrenar» solo abre la elección: la senda no cambia hasta elegir unidad.
    expect(await leerGuardado(page)).toEqual(antes);
    await evidencia(page, "entrenar-pide-unidad");
    const esperado = aplicar(run, { type: "campamento", accion: "entrenar", unidad: "u1" });
    await page.getByTestId("senda-campamento-entrenar-unidad-u1").click();
    await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("campamento");
    const g = await leerGuardado(page);
    expect(g.compania.find((u) => u.key === "u1")?.experiencia).toBe(
      esperado.compania.find((u) => u.key === "u1")?.experiencia,
    );
    expect(g.reloj).toBe(run.reloj + p.entrenar.coste.tramos);
    expect(g.provisiones).toBe(run.provisiones - p.entrenar.coste.provisiones);
    await evidencia(page, "tras-entrenar");

    await reemplazar(page, run);
    await continuar(page);
    await page.getByTestId("senda-campamento-seguir").click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    const s = await leerGuardado(page);
    expect(s.reloj).toBe(run.reloj);
    expect(s.provisiones).toBe(run.provisiones);
    await cabeceraEn(page, run.reloj);
    await evidencia(page, "seguir-de-largo-sin-gastar");
  });

  test("TC-510 varios días: en tres franjas del día 2 la cabecera da el día, la franja y el plazo del núcleo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const franjas: readonly Franja[] = ["alba", "dia", "noche"];
    let primera = true;
    for (const f of franjas) {
      // El segundo tramo de la franja `f` del día 2.
      const run = enMapaA(relojDe(f, 2, 2));
      expect(clockParts(ctx.config, run.reloj).dia).toBe(2);
      if (primera) await inyectar(page, run);
      else await reemplazar(page, run);
      primera = false;
      await continuar(page);
      await cabeceraEn(page, run.reloj);
      await expect(page.getByTestId("senda-reloj")).toContainText("Día 2");
      const franja = slotAt(ctx.config, run.reloj);
      expect(franja).toBe(f);
      await expect(page.getByTestId("senda-franja")).toHaveAttribute("data-franja", franja);
      await expect(page.getByTestId("senda-mapa")).toHaveAttribute("data-franja", franja);
      await expect(page.getByTestId("senda-mapa-dia")).toHaveAttribute("data-dia", "2");
      await expect(page.getByTestId("senda-plazo")).toHaveAttribute(
        "data-tramos",
        String(deadline(ctx, run) - run.reloj),
      );
      // v2: sin arco de 24 horas; el reloj de tramos marca la franja actual.
      await expect(
        page.getByTestId("senda-cabecera").getByTestId(`reloj-franja-${f}`),
      ).toHaveAttribute("data-estado", "actual");
      await expect(page.getByTestId("senda-cabecera").getByTestId("reloj-tramo-2")).toHaveAttribute(
        "data-estado",
        "actual",
      );
      await evidencia(page, `dia-2-${f}`);
    }
  });

  test("TC-511 mercado: comprar descuenta provisiones y el artículo queda vendido", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // Provisiones de sobra para todo lo que se compra aquí (no es un número de balance: es la suma de precios).
    const base = herida();
    const tanteo = enParada("mercado", base);
    const tp = tanteo.pendiente;
    if (tp?.fase !== "mercado") throw new Error(`fase ${tanteo.fase}`);
    const total = tp.articulos.reduce((s, a) => s + a.coste.provisiones, 0);
    const run = enParada("mercado", { ...base, provisiones: total });
    const p = run.pendiente;
    if (p?.fase !== "mercado") throw new Error(`fase ${run.fase}`);
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-mercado")).toBeVisible();
    await evidencia(page, "mercado");

    // Una reliquia: se paga, queda vendida y aparece en la cabecera.
    const reliquia = p.articulos.find((a) => a.tipo === "reliquia" && a.disponible);
    if (!reliquia?.reliquiaId) throw new Error("sin reliquia en venta");
    // EXP-CARTUCHO (DEC-088): «Comprar» cobra y entrega al momento, sin cesta.
    await verArticulo(page, reliquia.id);
    await page.getByTestId(`senda-comprar-${reliquia.id}`).click();
    await expect(page.getByTestId(`senda-articulo-${reliquia.id}`)).toHaveAttribute(
      "data-vendido",
      "true",
    );
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(run.provisiones - reliquia.coste.provisiones),
    );
    await expect(page.getByTestId(`senda-reliquia-${reliquia.reliquiaId}`)).toBeVisible();

    // Un recluta: se une a la compañía.
    const r1 = aplicar(run, { type: "comprar", articuloId: reliquia.id });
    const recluta =
      r1.pendiente?.fase === "mercado"
        ? r1.pendiente.articulos.find((a) => a.tipo === "recluta" && a.disponible)
        : undefined;
    if (!recluta) throw new Error("sin recluta disponible");
    await verArticulo(page, recluta.id);
    await page.getByTestId(`senda-comprar-${recluta.id}`).click();
    await expect(page.getByTestId(`senda-articulo-${recluta.id}`)).toHaveAttribute(
      "data-vendido",
      "true",
    );
    const r2 = aplicar(r1, { type: "comprar", articuloId: recluta.id });
    await expect(page.getByTestId("senda-compania-resumen").locator("li")).toHaveCount(
      r2.compania.length,
    );
    await evidencia(page, "reliquia-y-recluta-vendidos");

    // Curar a una unidad: pide la unidad, se paga y sigue a la venta (se repite).
    const curar = legalActions(ctx, r2).find(
      (a) => a.type === "comprar" && a.articuloId === "curar",
    );
    if (curar?.type !== "comprar" || !curar.unidad) throw new Error("nadie que curar");
    const r3 = aplicar(r2, curar);
    await verArticulo(page, "curar");
    await page.getByTestId("senda-comprar-curar").click();
    await page.getByTestId(`senda-comprar-curar-${curar.unidad}`).click();
    await expect(page.getByTestId(`senda-unidad-${curar.unidad}`)).toHaveAttribute(
      "data-pv",
      String(r3.compania.find((u) => u.key === curar.unidad)?.pv),
    );
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(r3.provisiones),
    );
    await expect(page.getByTestId("senda-articulo-curar")).toHaveAttribute("data-vendido", "false");
    await evidencia(page, "unidad-curada");
    await page.getByTestId("senda-mercado-salir").click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await evidencia(page, "fuera-del-mercado");
  });

  test("TC-512 [alternativo] sin provisiones o con la compañía llena, el artículo está desactivado con su motivo", async ({
    page,
    evidencia,
  }) => {
    const pobre = enParada("mercado", { ...herida(), provisiones: 0 });
    const p = pobre.pendiente;
    if (p?.fase !== "mercado") throw new Error(`fase ${pobre.fase}`);
    await inyectar(page, pobre);
    await continuar(page);
    for (const a of p.articulos.filter((x) => x.coste.provisiones > 0)) {
      await expect(page.getByTestId(`senda-comprar-${a.id}`)).toBeDisabled();
      await expect(page.getByTestId(`senda-articulo-motivo-${a.id}`)).toHaveAttribute(
        "data-motivo",
        "PROVISIONES_INSUFICIENTES",
      );
      await expect(page.getByTestId(`senda-articulo-motivo-${a.id}`)).toContainText(
        "No te alcanzan las provisiones",
      );
    }
    await evidencia(page, "sin-provisiones");

    const llenaBase = companiaLlena();
    const tanteo = enParada("mercado", llenaBase);
    const tp = tanteo.pendiente;
    if (tp?.fase !== "mercado") throw new Error(`fase ${tanteo.fase}`);
    const total = tp.articulos.reduce((s, a) => s + a.coste.provisiones, 0);
    const llena = enParada("mercado", { ...llenaBase, provisiones: total });
    const q = llena.pendiente;
    if (q?.fase !== "mercado") throw new Error(`fase ${llena.fase}`);
    await reemplazar(page, llena);
    await continuar(page);
    const reclutas = q.articulos.filter((a) => a.tipo === "recluta");
    expect(reclutas.length).toBeGreaterThan(0);
    for (const a of reclutas) {
      await expect(page.getByTestId(`senda-comprar-${a.id}`)).toBeDisabled();
      await expect(page.getByTestId(`senda-articulo-motivo-${a.id}`)).toHaveAttribute(
        "data-motivo",
        "COMPANIA_LLENA",
      );
      await expect(page.getByTestId(`senda-articulo-motivo-${a.id}`)).toContainText("completa");
    }
    await evidencia(page, "compania-llena");
  });

  test("TC-513 encrucijada: elegir una opción aplica sus efectos", async ({ page, evidencia }) => {
    const run = enEncuentro("desertor");
    const p = run.pendiente;
    if (p?.fase !== "encrucijada") throw new Error(`fase ${run.fase}`);
    const opcion = p.opciones.find((o) => o.disponible && !o.pideUnidad);
    if (!opcion) throw new Error("sin opción disponible");
    const esperado = aplicar(run, { type: "elegirOpcion", opcionId: opcion.id });
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-encrucijada")).toHaveAttribute(
      "data-encuentro",
      "desertor",
    );
    await expect(page.getByTestId("senda-encuentro-texto")).toHaveText(p.texto);
    for (const o of p.opciones)
      await expect(page.getByTestId(`senda-opcion-coste-${o.id}`)).toHaveAttribute(
        "data-provisiones",
        String(o.coste.provisiones),
      );
    await evidencia(page, "encrucijada-con-sus-opciones");
    await page.getByTestId(`senda-opcion-${opcion.id}`).click();
    await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("encrucijada");
    const g = await leerGuardado(page);
    expect(g.provisiones).toBe(esperado.provisiones);
    expect(g.reloj).toBe(esperado.reloj);
    expect(g.compania.map((u) => u.key)).toEqual(esperado.compania.map((u) => u.key));
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(esperado.provisiones),
    );
    await evidencia(page, "efectos-aplicados");
  });

  test("TC-514 [alternativo] opción impagable desactivada con su motivo y «El cofre sellado» con su probabilidad", async ({
    page,
    evidencia,
  }) => {
    // Una opción con coste y sin provisiones para pagarla.
    const ctx = sendaCtx();
    const conCoste = ctx.config.encuentros.find((e) =>
      e.opciones.some((o) => (o.coste?.provisiones ?? 0) > 0),
    );
    if (!conCoste) throw new Error("ningún encuentro con coste");
    const pobre = enEncuentro(conCoste.id, (r) => ({ ...r, provisiones: 0 }));
    const p = pobre.pendiente;
    if (p?.fase !== "encrucijada") throw new Error(`fase ${pobre.fase}`);
    const cara = p.opciones.find((o) => o.coste.provisiones > 0);
    if (!cara) throw new Error("sin opción con coste");
    await inyectar(page, pobre);
    await continuar(page);
    await expect(page.getByTestId(`senda-opcion-${cara.id}`)).toBeDisabled();
    await expect(page.getByTestId(`senda-opcion-motivo-${cara.id}`)).toHaveAttribute(
      "data-motivo",
      "PROVISIONES_INSUFICIENTES",
    );
    await expect(page.getByTestId(`senda-opcion-motivo-${cara.id}`)).toContainText(
      "No te alcanzan las provisiones",
    );
    const otra = p.opciones.find((o) => o.disponible);
    if (otra) await expect(page.getByTestId(`senda-opcion-${otra.id}`)).toBeEnabled();
    await evidencia(page, "opcion-impagable");

    // El cofre sellado: el azar se ve con su porcentaje antes de abrirlo.
    const cofre = enEncuentro("cofre");
    const c = cofre.pendiente;
    if (c?.fase !== "encrucijada") throw new Error(`fase ${cofre.fase}`);
    const abrir = c.opciones.find((o) => o.efectos.some((e) => e.kind === "azar"));
    const azar = abrir?.efectos.find((e) => e.kind === "azar");
    if (!abrir || azar?.kind !== "azar") throw new Error("el cofre no tiene azar");
    await reemplazar(page, cofre);
    await continuar(page);
    const linea = page.getByTestId(`senda-opcion-azar-${abrir.id}`);
    await expect(linea).toHaveAttribute("data-prob", String(azar.prob));
    await expect(linea).toContainText(`${Math.round(azar.prob * 100)} %`);
    await evidencia(page, "cofre-con-su-probabilidad");
  });
});
