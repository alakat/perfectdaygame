// La Senda v2, carril C (R3, C3-01): accesibilidad de las pantallas de La Senda (ESP-011 §7; REQ-099). Todo lo
// pulsable es un botón (o tiene su papel) con foco visible, los popups atrapan el foco y Escape cierra el de arriba,
// los avisos de error van en una región de alerta, los iconos decorativos están ocultos y los botones solo-icono
// llevan etiqueta, y los latidos se apagan con movimiento reducido y con `anim=0`.
import type { Page } from "@playwright/test";
import { arrivals } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  CLAVE_SENDA,
  RAPIDO,
  enAscenso,
  enBotin,
  enParada,
  inyectar,
  leerGuardado,
  nueva,
  reemplazar,
  sendaCtx,
  victoriaSegura,
} from "./senda-fixtures";
import { abrirCompania, verArticulo } from "./cartucho-b";

/** Pulsa Tabulador hasta que el foco llega al elemento con ese `data-testid`. */
async function tabHasta(page: Page, testid: string, max = 250): Promise<void> {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const t = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
    if (t === testid) return;
  }
  throw new Error(`el foco no llega a ${testid}`);
}

/** El elemento con el foco lo enseña: contorno de 2 px o más. */
async function focoVisible(page: Page): Promise<void> {
  const ancho = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el) return 0;
    const s = getComputedStyle(el);
    return s.outlineStyle === "none" ? 0 : parseFloat(s.outlineWidth);
  });
  expect(ancho).toBeGreaterThanOrEqual(2);
}

/** Entra en La Senda y pulsa «Continuar» solo con el teclado. */
async function continuarConTeclado(page: Page, query = RAPIDO): Promise<void> {
  await page.goto(`/?modo=senda&${query}`);
  await expect(page.getByTestId("senda-continuar")).toBeVisible();
  await tabHasta(page, "senda-continuar");
  await focoVisible(page);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("senda-juego")).toBeVisible();
}

/** Botones sin nombre accesible (ni texto, ni aria-label, ni aria-labelledby) dentro de la senda. */
async function botonesSinNombre(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-testid='senda-juego'] button")]
      .filter((b) => {
        const etiquetado = b.getAttribute("aria-labelledby");
        const texto =
          (b.getAttribute("aria-label") ?? "").trim() ||
          (etiquetado ? (document.getElementById(etiquetado)?.textContent ?? "").trim() : "") ||
          (b.textContent ?? "").trim();
        return texto === "";
      })
      .map((b) => b.getAttribute("data-testid") ?? b.outerHTML.slice(0, 80)),
  );
}

/** Iconos de interfaz sin etiqueta que no están ocultos al lector de pantalla. */
async function iconosVisiblesAlLector(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      [
        ...document.querySelectorAll(".pd-icono svg, .pd-icono img") /* EXP-ARTE: PNG o SVG */,
      ].filter((s) => s.getAttribute("aria-hidden") !== "true" && !s.getAttribute("aria-label"))
        .length,
  );
}

async function etiquetasCorrectas(page: Page): Promise<void> {
  expect(await botonesSinNombre(page)).toEqual([]);
  expect(await iconosVisiblesAlLector(page)).toBe(0);
}

test.describe("La Senda v2: accesibilidad", () => {
  test("TC-780 una etapa completa solo con el teclado: mapa, despliegue, combate, botín, ascenso y mercado", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    const ctx = sendaCtx();
    const run = nueva();
    await inyectar(page, run);
    await continuarConTeclado(page);

    // Mapa: se llega a la parada con Tabulador, Intro la selecciona y «Marchar» se confirma con Intro.
    const primera = arrivals(ctx, run)[0]?.paradaId;
    if (!primera) throw new Error("sin parada elegible");
    await tabHasta(page, `senda-nodo-${primera}`);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("senda-mapa-detalle")).toHaveAttribute("data-parada", primera);
    await tabHasta(page, "senda-marchar");
    await focoVisible(page);
    await evidencia(page, "mapa-con-teclado");
    await page.keyboard.press("Enter");

    // Despliegue: Espacio saca y mete una unidad; Intro despliega.
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    const g = await leerGuardado(page);
    if (g.pendiente?.fase !== "despliegue") throw new Error(`fase ${g.fase}`);
    await tabHasta(page, "senda-desplegar-u1");
    await page.keyboard.press("Space");
    await expect(page.getByTestId("senda-desplegar-u1")).not.toBeChecked();
    await page.keyboard.press("Space");
    await expect(page.getByTestId("senda-desplegar-u1")).toBeChecked();
    await tabHasta(page, "senda-desplegar");
    await focoVisible(page);
    await evidencia(page, "despliegue-con-teclado");
    await page.keyboard.press("Enter");

    // Combate: la tecla H abre una sola leyenda (la de la cabecera de La Senda) y Escape la cierra.
    await expect(page.getByTestId("senda-batalla")).toBeVisible({ timeout: 30_000 });
    await page.locator("body").click({ position: { x: 2, y: 2 } });
    await page.keyboard.press("h");
    await expect(page.getByTestId("leyenda")).toHaveCount(1);
    await evidencia(page, "combate-una-sola-leyenda");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("leyenda")).toHaveCount(0);

    // Botín: una carta que no pide unidad, Espacio la elige e Intro continúa.
    const botin = enBotin();
    const pb = botin.pendiente;
    if (pb?.fase !== "botin") throw new Error("sin botín");
    const i = pb.opciones.findIndex((o) => o.disponible && !o.pideUnidad);
    await page.evaluate(() => window.localStorage.removeItem("perfectday.senda.batalla.v2"));
    await reemplazar(page, botin);
    await continuarConTeclado(page);
    await tabHasta(page, `senda-botin-${i}`);
    await page.keyboard.press("Space");
    await expect(page.getByTestId("senda-botin")).toHaveAttribute(
      "data-elegida",
      pb.opciones[i]?.id ?? "",
    );
    await tabHasta(page, "senda-botin-continuar");
    await focoVisible(page);
    await evidencia(page, "botin-con-teclado");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await leerGuardado(page)).pendiente?.fase).not.toBe("botin");

    // Ascenso: Intro selecciona el atributo y «Confirmar» lo aplica.
    const ascenso = enAscenso();
    const pa = ascenso.pendiente;
    if (pa?.fase !== "ascenso") throw new Error("sin ascenso");
    await reemplazar(page, ascenso);
    await continuarConTeclado(page);
    await tabHasta(page, `senda-ascenso-${pa.opciones[0]}`);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("senda-ascenso")).toHaveAttribute(
      "data-elegida",
      pa.opciones[0] ?? "",
    );
    await tabHasta(page, "senda-ascenso-confirmar");
    await evidencia(page, "ascenso-con-teclado");
    await page.keyboard.press("Enter");
    await expect
      .poll(async () => {
        const r = await leerGuardado(page);
        return r.pendiente?.fase === "ascenso" ? r.pendiente.punto : "hecho";
      })
      .not.toBe(pa.punto);

    // Mercado: a la cesta, pagar y salir.
    const mercado = enParada("mercado");
    const pm = mercado.pendiente;
    if (pm?.fase !== "mercado") throw new Error("sin mercado");
    const art = pm.articulos.find(
      (a) =>
        a.disponible &&
        !a.pideUnidad &&
        a.tipo !== "quitarMaldicion" &&
        a.tipo !== "quitarAfliccion" &&
        a.coste.provisiones <= mercado.provisiones,
    );
    if (!art) throw new Error("sin artículo comprable");
    await reemplazar(page, mercado);
    await continuarConTeclado(page);
    // EXP-CARTUCHO (DEC-088): sin cesta; el artículo se compra con Intro en su botón (en su pestaña).
    await verArticulo(page, art.id);
    await tabHasta(page, `senda-comprar-${art.id}`);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("senda-mercado-comprado")).toBeVisible();
    await evidencia(page, "mercado-con-teclado");
    await tabHasta(page, "senda-mercado-salir");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
  });

  test("TC-781 botones con nombre, iconos decorativos ocultos y avisos de error en una región de alerta", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // Mapa y cabecera.
    await inyectar(page, nueva());
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await etiquetasCorrectas(page);
    // El botón solo-icono de la leyenda lleva etiqueta.
    await expect(page.getByTestId("leyenda-abrir")).toHaveAttribute("aria-label", /Leyenda/);
    await evidencia(page, "mapa-etiquetas");

    // Despliegue: una casilla fuera de la zona propia se rechaza en una región de alerta; las casillas de la zona
    // son botones que se alcanzan con el teclado.
    await reemplazar(page, victoriaSegura());
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    await etiquetasCorrectas(page);
    const zona = page.locator('[data-testid^="senda-casilla-"][data-zona="A"]').first();
    await expect(zona).toHaveAttribute("role", "button");
    await expect(zona).toHaveAttribute("tabindex", "0");
    await expect(zona).toHaveAttribute("aria-label", /Casilla/);
    const fuera = page.locator('[data-testid^="senda-casilla-"][data-zona="B"]').first();
    await fuera.click();
    await expect(page.getByTestId("senda-casilla-rechazada")).toHaveAttribute("role", "alert");
    await evidencia(page, "despliegue-alerta");

    // Mercado: la cesta que no alcanza avisa en una región de alerta.
    const mercado = enParada("mercado");
    const pm = mercado.pendiente;
    if (pm?.fase !== "mercado") throw new Error("sin mercado");
    const caro = pm.articulos.find(
      (a) => a.disponible && !a.pideUnidad && a.tipo !== "quitarMaldicion",
    );
    if (!caro) throw new Error("sin artículo");
    await reemplazar(page, { ...mercado, provisiones: Math.max(0, caro.coste.provisiones - 1) });
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-mercado")).toBeVisible();
    await etiquetasCorrectas(page);
    // EXP-CARTUCHO (DEC-088): sin cesta, lo que no alcanza ya está apagado con su motivo.
    await verArticulo(page, caro.id);
    await expect(page.getByTestId(`senda-comprar-${caro.id}`)).toBeDisabled();
    await expect(page.getByTestId(`senda-articulo-motivo-${caro.id}`)).toContainText("Faltan");
    await evidencia(page, "mercado-alerta");

    // Error de la senda: un guardado inválido se avisa en una región de alerta en el inicio.
    await page.evaluate((k) => window.localStorage.setItem(k, "{basura"), CLAVE_SENDA);
    await page.reload();
    await expect(page.getByTestId("senda-guardado-invalido")).toHaveAttribute("role", "alert");
    await evidencia(page, "guardado-invalido-alerta");
    expect(ctx.config.compania.plazasMax).toBeGreaterThan(0);
  });

  test("TC-782 los latidos de las paradas elegibles se apagan con movimiento reducido y con anim=0", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, nueva());
    const latido = page.locator(".senda-nodo-latido").first();
    const animacion = () => latido.evaluate((el) => getComputedStyle(el).animationName);
    // Con animaciones y sin preferencia: late.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/?modo=senda");
    await page.getByTestId("senda-continuar").click();
    await expect(latido).toBeVisible();
    expect(await animacion()).toBe("senda-latido");
    await evidencia(page, "con-latido");
    // Con movimiento reducido: no late.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(animacion).toBe("none");
    await evidencia(page, "movimiento-reducido");
    // Con anim=0 (sin preferencia): tampoco.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-continuar").click();
    await expect(latido).toBeVisible();
    expect(await animacion()).toBe("none");
    await evidencia(page, "anim-0");
  });

  test("TC-783 [alternativo] Escape cierra el popup de arriba y no el de debajo; el foco vuelve a donde estaba", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, nueva());
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-continuar").click();
    // Ficha de una unidad desde la tira de la compañía (popup de abajo).
    await abrirCompania(page); // EXP-CARTUCHO: la compañía, en su ventana
    await page.getByTestId("senda-tarjeta-u1").click();
    const ficha = page.getByTestId("senda-ficha");
    await expect(ficha).toBeVisible();
    // El foco queda atrapado en la ficha: Tabulador no sale de ella.
    for (let i = 0; i < 40; i++) await page.keyboard.press("Tab");
    expect(await ficha.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    // La leyenda (H) se abre encima, con el foco en el aspa de la ficha (un tooltip con foco también se cerraría
    // con Escape antes que la ficha: es lo que tiene encima).
    await ficha.getByTestId("popup-cerrar").focus();
    await page.keyboard.press("h");
    const leyenda = page.getByTestId("leyenda");
    await expect(leyenda).toBeVisible();
    const encima = await leyenda.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const arriba = document.elementFromPoint(r.left + r.width / 2, r.top + 20);
      return arriba !== null && el.contains(arriba);
    });
    expect(encima).toBe(true);
    await evidencia(page, "leyenda-sobre-la-ficha");
    // Escape cierra solo la leyenda; la ficha sigue abierta y recupera el foco.
    await page.keyboard.press("Escape");
    await expect(leyenda).toHaveCount(0);
    await expect(ficha).toBeVisible();
    expect(await ficha.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await evidencia(page, "queda-la-ficha");
    // Escape otra vez cierra la ficha y el foco vuelve a la tarjeta que la abrió.
    await page.keyboard.press("Escape");
    await expect(ficha).toHaveCount(0);
    await abrirCompania(page); // EXP-CARTUCHO: la compañía, en su ventana
    await expect(page.getByTestId("senda-tarjeta-u1")).toBeFocused();
    await evidencia(page, "sin-popups");
  });
});
