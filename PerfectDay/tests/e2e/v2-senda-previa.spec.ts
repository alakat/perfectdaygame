// La Senda v2, carril C (R2, C2-04): pantalla previa a la batalla (ESP-011 §5.6). Rival por asaltos con retratos y
// arquetipo, avisos de `RivalPendiente.avisos` (Sentencia con la unidad que la lleva), «si pierdes, la senda
// termina» con el modo, mini tablero con las dos zonas, plazas con sus precios (`slotOffer().precios`), compañía y
// «¿potenciar o añadir?» con los precios de la configuración.
import {
  effectiveConfig,
  rivalCatalog,
  rivalDeployment,
  slotOffer,
  typicalRecruit,
} from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  anteAsaltos,
  conMuerta,
  conRivalQue,
  conSentencia,
  continuar,
  inyectar,
  marchar,
  nueva,
  plazoVencido,
  propuesta,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";

test.describe("La Senda v2: pantalla previa", () => {
  test("TC-718 rival por asaltos con retratos, lo que está en juego, mini tablero, plazas y compañía", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = marchar(anteAsaltos());
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
    await inyectar(page, run);
    await continuar(page);
    const previa = page.getByTestId("senda-despliegue");
    await expect(previa).toHaveAttribute("data-asaltos", String(p.asaltos));
    await expect(page.getByTestId("senda-rival")).toContainText(p.rival.name);
    // Un asalto por fila, con un retrato rival por unidad y su arquetipo; el asalto en curso, resaltado.
    const cat = rivalCatalog(ctx);
    await expect(page.getByTestId("senda-previa-asaltos")).toHaveAttribute(
      "data-asaltos",
      String(p.rival.asaltos.length),
    );
    for (const [i, a] of p.rival.asaltos.entries()) {
      const fila = page.getByTestId(`senda-previa-asaltos-${i + 1}`);
      await expect(fila).toHaveAttribute("data-unidades", String(a.units.length));
      for (const [j, u] of a.units.entries())
        await expect(page.getByTestId(`senda-previa-asaltos-${i + 1}-${j}`)).toContainText(
          cat.units[u.unitId]?.name ?? u.unitId,
        );
    }
    await expect(page.getByTestId("senda-previa-asaltos-1")).toHaveClass(/senda-asalto--actual/);
    // Lo que está en juego, con el modo.
    await expect(page.getByTestId("senda-en-juego")).toContainText("Si pierdes, la senda termina");
    await expect(page.getByTestId("senda-en-juego")).toContainText("quien caiga no vuelve");
    await expect(page.getByTestId("senda-en-juego").getByTestId("sello-modo")).toHaveAttribute(
      "data-modo",
      "permanente",
    );
    // Mini tablero: zona propia y zona rival.
    await expect(
      page.locator('[data-testid^="senda-casilla-"][data-zona="A"]').first(),
    ).toBeVisible();
    await expect(
      page.locator('[data-testid^="senda-casilla-"][data-zona="B"]').first(),
    ).toBeVisible();
    // Plazas: compradas, la siguiente con su precio y las posteriores con el suyo.
    const oferta = slotOffer(ctx, run);
    const max = effectiveConfig(ctx, run.ascension).compania.plazasMax;
    for (let n = 1; n <= max; n++) {
      const plaza = page.getByTestId(`plaza-${n}`);
      const precio = oferta.precios.find((x) => x.plaza === n)?.precio;
      if (n <= p.plazas) await expect(plaza).toHaveAttribute("data-precio", "");
      else await expect(plaza).toHaveAttribute("data-precio", String(precio));
    }
    // Compañía: la propuesta en batalla y el resto en la reserva.
    const enBatalla = propuesta(run);
    for (const u of run.compania)
      await expect(page.getByTestId(`senda-despliegue-${u.key}`)).toHaveAttribute(
        "data-estado",
        enBatalla.includes(u.key) ? "batalla" : "reserva",
      );
    await evidencia(page, "pantalla-previa");
    // Un retrato rival abre su ficha.
    await page.getByTestId("senda-previa-asaltos-1-0").getByRole("button").click();
    await expect(page.getByTestId("senda-ficha").locator(".senda-ficha")).toHaveAttribute(
      "data-bando",
      "rival",
    );
    await evidencia(page, "ficha-del-rival");
  });

  test("TC-719 avisos del rival: Sentencia con la unidad que la lleva y refuerzos por el plazo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = conSentencia(marchar(nueva()));
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
    await inyectar(page, run);
    await continuar(page);
    const avisos = page.getByTestId("senda-previa-avisos");
    await expect(avisos).toHaveAttribute("data-avisos", p.rival.avisos.join(" "));
    // Sentencia: dice qué unidad la lleva, y esa unidad lleva su insignia.
    const cat = rivalCatalog(ctx);
    const marcadas = p.rival.asaltos.flatMap((a, i) =>
      a.units.flatMap((u, j) => (u.sentencia ? [{ i, j, nombre: cat.units[u.unitId]?.name }] : [])),
    );
    expect(marcadas.length).toBeGreaterThan(0);
    for (const m of marcadas) {
      await expect(page.getByTestId("senda-previa-avisos-sentencia")).toContainText(m.nombre ?? "");
      await expect(
        page.getByTestId(`senda-previa-asaltos-${m.i + 1}-${m.j}-sentencia`),
      ).toBeVisible();
    }
    await evidencia(page, "aviso-de-sentencia");

    // Plazo vencido: el rival trae refuerzos y lo avisa.
    const tarde = marchar(plazoVencido(nueva()));
    const q = tarde.pendiente;
    if (q?.fase !== "despliegue") throw new Error(`fase ${tarde.fase}`);
    expect(q.rival.avisos).toContain("refuerzos");
    await reemplazar(page, tarde);
    await continuar(page);
    await expect(page.getByTestId("senda-previa-avisos-refuerzos")).toContainText(
      String(q.rival.refuerzosPlazo),
    );
    await expect(page.getByTestId("senda-aviso-recargo")).toHaveAttribute(
      "data-refuerzos",
      String(q.rival.refuerzosPlazo),
    );
    await evidencia(page, "aviso-de-refuerzos");

    // Despliega fuera de su zona (N3-01): el mini tablero marca las casillas reales del rival con su número.
    const fuera = marchar(conRivalQue((r) => r.avisos.includes("fueraDeZona")));
    const f = fuera.pendiente;
    if (f?.fase !== "despliegue") throw new Error(`fase ${fuera.fase}`);
    const asalto = f.rival.asaltos[f.asalto - 1];
    const mapa = ctx.maps.find((m) => m.id === f.mapId);
    if (!asalto || !mapa) throw new Error("sin asalto o sin mapa");
    const casillas = rivalDeployment(
      rivalCatalog(ctx),
      mapa,
      asalto.despliegue,
      asalto.units.length,
    );
    await reemplazar(page, fuera);
    await continuar(page);
    await expect(page.getByTestId("senda-casillas-fuera-de-zona")).toHaveAttribute(
      "data-casillas",
      String(casillas.length),
    );
    for (const [i, [x, y]] of casillas.entries())
      await expect(page.getByTestId(`senda-casilla-${x}-${y}`)).toHaveAttribute(
        "data-rival",
        String(i + 1),
      );
    await evidencia(page, "casillas-reales-del-rival");
  });

  test("TC-720 «¿potenciar o añadir?» compara la siguiente plaza con lo que se compraría con las mismas provisiones", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = marchar(nueva());
    const oferta = slotOffer(ctx, run);
    const config = effectiveConfig(ctx, run.ascension);
    await inyectar(page, run);
    await continuar(page);
    // EXP-CARTUCHO: la comparación se abre desde el contador de plazas, en una ventana.
    await page.getByTestId("senda-potenciar-abrir").click();
    const pot = page.getByTestId("senda-potenciar-popup").getByTestId("senda-potenciar");
    await expect(pot).toHaveAttribute("data-provisiones", String(run.provisiones));
    await expect(pot).toHaveAttribute("data-precio-plaza", String(oferta.precio));
    await expect(page.getByTestId("senda-potenciar-anadir")).toContainText(
      `La plaza ${oferta.siguiente} cuesta ${oferta.precio} provisiones`,
    );
    // El recluta tipo (N3-01): un soldado de rango 1 al precio de este mercado.
    const recluta = typicalRecruit(ctx, run);
    await expect(page.getByTestId("senda-potenciar-recluta")).toHaveAttribute(
      "data-precio",
      String(recluta.precio),
    );
    await expect(page.getByTestId("senda-potenciar-recluta")).toContainText(
      `${ctx.catalog.units[recluta.unitId]?.name ?? ""} de rango ${recluta.rank}`,
    );
    await expect(page.getByTestId("senda-potenciar-curar")).toHaveAttribute(
      "data-precio",
      String(config.mercado.curar),
    );
    await expect(page.getByTestId("senda-potenciar-entrenar")).toHaveAttribute(
      "data-precio",
      String(config.descansos.campamento.entrenar.coste),
    );
    await expect(page.getByTestId("senda-potenciar-reliquia")).toHaveAttribute(
      "data-precio",
      `${config.mercado.reliquias.precioMin}–${config.mercado.reliquias.precioMax}`,
    );
    await evidencia(page, "potenciar-o-anadir");
    // El estandarte con candado abre el cuadro informativo, sin botón de compra.
    await page.getByTestId("popup-cerrar").click(); // EXP-CARTUCHO: cierra la comparación
    await page.getByTestId("plaza-candado").click();
    const info = page.getByTestId("plaza-candado-info");
    await expect(page.getByTestId("plaza-candado-precio")).toContainText(
      `te quedarían ${run.provisiones - (oferta.precio ?? 0)}`,
    );
    await expect(info.getByRole("button", { name: /comprar/i })).toHaveCount(0);
    await evidencia(page, "cuadro-del-candado");
  });

  test("TC-721 [alternativo] sin ninguna unidad elegida no se empieza; con menos unidades vivas que plazas, las sobrantes se ven vacías", async ({
    page,
    evidencia,
  }) => {
    const run = marchar(nueva());
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
    await inyectar(page, run);
    await continuar(page);
    for (const k of propuesta(run)) await page.getByTestId(`senda-desplegar-${k}`).uncheck();
    await expect(page.getByTestId("senda-desplegar")).toBeDisabled();
    await expect(page.getByTestId("senda-desplegar-motivo")).toHaveText(
      "Elige al menos una unidad.",
    );
    await evidencia(page, "sin-unidades-elegidas");

    // Una unidad muerta: dos vivas y tres plazas; la tercera plaza se ve vacía y se puede empezar.
    const corta = marchar(conMuerta(nueva(), "u3"));
    const q = corta.pendiente;
    if (q?.fase !== "despliegue") throw new Error(`fase ${corta.fase}`);
    expect(q.maximo).toBeLessThan(q.plazas);
    await reemplazar(page, corta);
    await continuar(page);
    for (let n = q.maximo + 1; n <= q.plazas; n++)
      await expect(page.getByTestId(`plaza-${n}`)).toHaveAttribute("data-estado", "vacia");
    await expect(page.getByTestId("senda-desplegar")).toBeEnabled();
    await evidencia(page, "plazas-sobrantes-vacias");
  });
});
