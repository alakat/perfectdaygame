// Pendientes P-05, P-07 y P-10 de la prueba del Cartucho isométrico (okf/plan/PENDIENTES-exp-cartucho.md):
// P-05, nota «Aguante ante un rival tipo» de la ficha (TC-930, TC-931); P-07, popup con la explicación de cada recurso
// de la cabecera de La Senda con ratón, teclado y toque (TC-932..TC-935); P-10, confirmación de marchar de noche como
// widget junto a «Marchar», dentro de la ventana a 1280×720 y 1366×768 (TC-936..TC-938). TC-939 es el unitario.
// Evidencias en tests/evidence/<fecha>/EXP-ARTE/<TC>/ y copia para revisión en okf/arte/exp-arte/ps-<TC>-NN-*.png
// (PD_CAPTURAS cambia esa carpeta; el worktree la apunta al checkout principal).
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  arrivals,
  effectiveConfig,
  lightAt,
  runCatalog,
  typicalRival,
  unitAttrs,
  unitMaxPv,
  type RunState,
} from "../../packages/senda/src/index";
import { serAcertada, textoAguante } from "../../apps/client/src/game/senda/ficha";
import { pct } from "../../apps/client/src/game/senda/format";
import {
  explicacionesCabecera,
  type RecursoCabecera,
} from "../../apps/client/src/game/senda/recursos";
import { FECHA, tcDe } from "./evidence";
import {
  conPrimeraParada,
  continuar,
  deNoche,
  elegirParada,
  enVigilia,
  inyectar,
  leerGuardado,
  nueva,
  plazoVencido,
  sendaCtx,
} from "./senda-fixtures";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");

const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, "EXP-ARTE", tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const nombre = `${String(n).padStart(2, "0")}-${paso}.png`;
      const path = join(dir, nombre);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `ps-${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

const PEQUENA = { width: 1280, height: 720 };
const PORTATIL = { width: 1366, height: 768 };

async function caja(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error("sin caja");
  return b;
}

/** La caja cabe entera en la ventana. */
function dentro(
  b: { x: number; y: number; width: number; height: number },
  v: { width: number; height: number },
): boolean {
  return b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width && b.y + b.height <= v.height;
}

/** Distancia entre dos cajas (0 si se tocan o se solapan). */
function distancia(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): number {
  const dx = Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width));
  const dy = Math.max(0, b.y - (a.y + a.height), a.y - (b.y + b.height));
  return Math.hypot(dx, dy);
}

const solapan = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Números de la nota de aguante tal como los calcula la ficha (núcleo + helpers del cliente). */
function aguanteDe(run: RunState, key: string) {
  const ctx = sendaCtx();
  const config = effectiveConfig(ctx, run.ascension);
  const cat = runCatalog(ctx, run, lightAt(config, run.reloj));
  const rival = typicalRival(ctx);
  const s = serAcertada(cat, rival, unitAttrs(ctx, run, key));
  if (!s) throw new Error("el rival tipo no tiene arma");
  const max = unitMaxPv(ctx, run, key);
  return { s, max, texto: textoAguante(rival, s, max, true) };
}

test.describe("P-05 ficha: aguante ante un rival tipo", () => {
  test.use({ viewport: PORTATIL });

  test("TC-930 la nota dice quién golpea, con qué arma, el acierto, el daño sobre sus PV máximos y los golpes para derribarla", async ({
    page,
    evidencia,
  }) => {
    // Una unidad recia (VIT 9, RES 3) para que aguante varios golpes del rival tipo.
    const base0 = nueva();
    const u = base0.compania[0];
    if (!u) throw new Error("sin compañía");
    const recia = { ...u, attrs: { ...u.attrs, VIT: 9, RES: 3 }, pv: 900 };
    const run: RunState = { ...base0, compania: [recia, ...base0.compania.slice(1)] };
    const { s, max, texto } = aguanteDe(run, u.key);
    expect(s.danio.hitsToKill).toBeGreaterThan(1);
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId(`senda-ficha-abrir-${u.key}`).click();
    const nota = page.getByTestId("senda-ficha").getByTestId("senda-ficha-ser-acertada");
    await expect(nota.getByRole("heading")).toHaveText("Aguante ante un rival tipo");
    await expect(nota.getByTestId("senda-ficha-aguante-texto")).toHaveText(texto);
    await expect(nota).toContainText(`de sus ${max} PV por golpe`);
    await expect(nota).toContainText(`unos ${s.danio.hitsToKill} golpes para derribarla`);
    await expect(nota).toContainText("enemigo de rango 1 con Espada");
    await expect(nota).toHaveAttribute("data-pv-max", String(max));
    await expect(nota).not.toContainText("Al defenderse");
    await nota.scrollIntoViewIfNeeded();
    await evidencia(page, "aguante-varios-golpes");
  });

  test("TC-931 [alternativo] si el rival tipo hace más daño medio que sus PV, la nota dice que la derribaría de un solo golpe", async ({
    page,
    evidencia,
  }) => {
    // Ola 7 (DEC-125): con la supervivencia de la senda larga (vitFactor 1,3) ninguna unidad inicial cae de un golpe
    // del rival tipo; como en TC-930, se fija a mano una unidad frágil (VIT 1, RES 0).
    const base0 = nueva();
    const u = base0.compania[0];
    if (!u) throw new Error("sin compañía");
    const debil = { ...u, attrs: { ...u.attrs, VIT: 1, RES: 0 } };
    const run0: RunState = { ...base0, compania: [debil, ...base0.compania.slice(1)] };
    const run: RunState = {
      ...run0,
      compania: run0.compania.map((x) =>
        x.key === u.key ? { ...x, pv: unitMaxPv(sendaCtx(), run0, u.key) } : x,
      ),
    };
    const fragil = run.compania.find((x) => aguanteDe(run, x.key).s.danio.hitsToKill === 1);
    if (!fragil) throw new Error("ninguna unidad cae de un golpe del rival tipo");
    const { s, max, texto } = aguanteDe(run, fragil.key);
    expect(s.danio.expected).toBeGreaterThanOrEqual(max);
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId(`senda-ficha-abrir-${fragil.key}`).click();
    const nota = page.getByTestId("senda-ficha").getByTestId("senda-ficha-ser-acertada");
    await expect(nota.getByTestId("senda-ficha-aguante-texto")).toHaveText(texto);
    await expect(nota).toContainText(`más que sus ${max} PV: la derribaría de un solo golpe`);
    // Ola 3.1: sin tirada (v2) no se dice «el 100 % de las veces»; con tirada, sí.
    if (s.acierto < 0.995) await expect(nota).toContainText(`${pct(s.acierto)} de las veces`);
    else await expect(nota).not.toContainText("de las veces");
    await nota.scrollIntoViewIfNeeded();
    await evidencia(page, "aguante-un-golpe");
  });
});

/** Recursos de la cabecera presentes con la senda por defecto (ascensión 0, sin senda del día, sin vigilia). */
const BASICOS: readonly RecursoCabecera[] = [
  "reloj",
  "luz",
  "plazo",
  "sinAcampar",
  "provisiones",
  "plazas",
  "modo",
  "semilla",
  "compania",
];

test.describe("P-07 cabecera: explicación de cada recurso", () => {
  test.use({ viewport: PEQUENA });

  test("TC-932 al pasar el ratón por cada recurso sale su explicación (qué es, para qué sirve, cómo cambia) dentro de la ventana", async ({
    page,
    evidencia,
  }) => {
    const run = nueva();
    const ex = explicacionesCabecera(effectiveConfig(sendaCtx(), run.ascension));
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-cabecera")).toBeVisible();
    // Ya no hay tooltip nativo en los datos con explicación: no salen dos a la vez.
    await expect(page.getByTestId("senda-provisiones")).not.toHaveAttribute("title", /.*/);
    for (const id of BASICOS) {
      const ancla = page.getByTestId(`senda-explicacion-ancla-${id}`).first();
      await ancla.hover();
      const pop = page.getByTestId("senda-explicacion");
      await expect(pop).toHaveCount(1);
      await expect(pop).toHaveAttribute("data-recurso", id);
      await expect(pop).toContainText(ex[id].titulo);
      await expect(pop).toContainText(ex[id].que);
      await expect(pop).toContainText(ex[id].sirve);
      await expect(pop).toContainText(ex[id].cambia);
      await expect(pop).not.toHaveAttribute("data-lado", "");
      expect(dentro(await caja(pop), PEQUENA), id).toBe(true);
      if (id === "provisiones" || id === "reloj" || id === "compania") {
        await evidencia(page, `explicacion-${id}`);
      }
    }
    await expect(page.getByTestId("senda-explicacion-resumen")).toContainText(/ · PV \d+\/\d+/);
    await page.mouse.move(640, 600);
    await expect(page.getByTestId("senda-explicacion")).toHaveCount(0);
  });

  test("TC-933 con el teclado: el foco abre la explicación, el dato la enlaza con aria-describedby y Escape la cierra", async ({
    page,
    evidencia,
  }) => {
    const run = nueva();
    const ex = explicacionesCabecera(effectiveConfig(sendaCtx(), run.ascension));
    await inyectar(page, run);
    await continuar(page);
    const prov = page.getByTestId("senda-explicacion-ancla-provisiones");
    await prov.focus();
    await expect(prov).toBeFocused();
    const pop = page.getByTestId("senda-explicacion");
    await expect(pop).toHaveAttribute("data-recurso", "provisiones");
    // aria-describedby apunta a un texto que siempre está en el DOM (aunque el popup se cierre).
    const idTexto = await prov.getAttribute("aria-describedby");
    if (!idTexto) throw new Error("sin aria-describedby");
    const texto = page.locator(`[id="${idTexto}"]`);
    await expect(texto).toContainText(ex.provisiones.que);
    await expect(texto).toContainText(`Provisiones: ${run.provisiones}`);
    await evidencia(page, "foco-en-provisiones");
    // Tab pasa al siguiente dato y su explicación sustituye a la anterior.
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("senda-explicacion-ancla-plazas")).toBeFocused();
    await expect(pop).toHaveAttribute("data-recurso", "plazas");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("senda-explicacion")).toHaveCount(0);
    await expect(page.getByTestId("senda-explicacion-ancla-plazas")).toBeFocused();
    await expect(texto).toHaveCount(1);
    await evidencia(page, "escape-cierra");
  });

  test("TC-934 en pantalla táctil: tocar un recurso abre su explicación, tocarlo otra vez o fuera la cierra", async ({
    browser,
  }) => {
    const ctxNav = await browser.newContext({
      baseURL: test.info().project.use.baseURL,
      viewport: PEQUENA,
      hasTouch: true,
    });
    const page = await ctxNav.newPage();
    const run = nueva();
    await inyectar(page, run);
    await continuar(page);
    const prov = page.getByTestId("senda-explicacion-ancla-provisiones");
    const pop = page.getByTestId("senda-explicacion");
    await prov.tap();
    await expect(pop).toHaveAttribute("data-recurso", "provisiones");
    expect(dentro(await caja(pop), PEQUENA)).toBe(true);
    // Evidencia manual (otro contexto del navegador): misma carpeta y prefijo que el resto.
    const tc = "TC-934";
    const dir = join(ROOT, "tests/evidence", FECHA, "EXP-ARTE", tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    const foto = async (n: string) => {
      const path = join(dir, n);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `ps-${tc}-${n}`));
      test.info().annotations.push({ type: "evidencia", description: path });
    };
    await foto("01-toque-abre.png");
    await prov.tap();
    await expect(pop).toHaveCount(0);
    await page.getByTestId("senda-explicacion-ancla-plazas").tap();
    await expect(pop).toHaveAttribute("data-recurso", "plazas");
    // Tocar fuera (en el mapa) la cierra.
    await page.touchscreen.tap(640, 600);
    await expect(pop).toHaveCount(0);
    // El botón de la ficha sigue abriendo la ficha (no lo secuestra el popup).
    const u = run.compania[0];
    if (!u) throw new Error("sin compañía");
    await page.getByTestId(`senda-ficha-abrir-${u.key}`).tap();
    await expect(page.getByTestId("senda-ficha")).toBeVisible();
    await foto("02-ficha-desde-el-toque.png");
    await ctxNav.close();
  });

  test("TC-935 [alternativo] con el plazo vencido y la vigilia, sus explicaciones cuentan los refuerzos y el Agotamiento", async ({
    page,
    evidencia,
  }) => {
    const run = enVigilia(plazoVencido());
    const ex = explicacionesCabecera(effectiveConfig(sendaCtx(), run.ascension));
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-explicacion-ancla-plazo").hover();
    const pop = page.getByTestId("senda-explicacion");
    await expect(pop).toContainText(/Plazo vencido: los rivales traen \d+ refuerzos?/);
    await expect(pop).toContainText(ex.plazo.cambia);
    expect(dentro(await caja(pop), PEQUENA)).toBe(true);
    await evidencia(page, "plazo-vencido");
    await page.getByTestId("senda-explicacion-ancla-vigilia").hover();
    await expect(pop).toHaveAttribute("data-recurso", "vigilia");
    await expect(pop).toContainText("Agotamiento");
    await expect(pop).toContainText(ex.vigilia.cambia);
    expect(dentro(await caja(pop), PEQUENA)).toBe(true);
    await evidencia(page, "vigilia");
  });
});

/** Senda de noche con la primera parada elegible como batalla: marchar tiene riesgo de mal encuentro. */
function nocturna() {
  const run = conPrimeraParada("batalla", deNoche(nueva()));
  const l = arrivals(sendaCtx(), run)[0];
  if (!l) throw new Error("sin llegada");
  expect(l.riesgo).toBeGreaterThan(0);
  return { run, l };
}

/** La confirmación sale junto a «Marchar», sin taparlo y entera dentro de la ventana. */
async function junto(page: Page, v: { width: number; height: number }): Promise<void> {
  const dialogo = page.getByTestId("senda-marcha-noche");
  await expect(dialogo).toBeVisible();
  await expect(dialogo).not.toHaveAttribute("data-lado", "");
  // Tras abrirla o cambiar el tamaño de la ventana se recoloca en el fotograma siguiente: se espera a que asiente.
  await expect
    .poll(
      async () => {
        const d = await caja(dialogo);
        const m = await caja(page.getByTestId("senda-marchar"));
        return dentro(d, v) && !solapan(d, m) && distancia(d, m) <= 16;
      },
      { timeout: 3_000 },
    )
    .toBe(true);
  // Se ve sin desplazar la página: la confirmación está en la vista actual.
  expect(await dialogo.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
}

test.describe("P-10 confirmación de marchar de noche junto a «Marchar»", () => {
  test("TC-936 a 1280×720 la confirmación sale junto a «Marchar», dentro de la ventana; Escape espera y devuelve el foco", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PEQUENA);
    const { run, l } = nocturna();
    await inyectar(page, run);
    await continuar(page);
    await elegirParada(page, l.paradaId);
    await page.getByTestId("senda-marchar").click();
    await junto(page, PEQUENA);
    const dialogo = page.getByTestId("senda-marcha-noche");
    await expect(dialogo).toHaveAttribute("role", "alertdialog");
    await expect(dialogo).toContainText(`riesgo de mal encuentro ${pct(l.riesgo)}`);
    await expect(page.getByTestId("senda-marcha-noche-cancelar")).toBeFocused();
    await evidencia(page, "confirmacion-1280x720");
    await page.keyboard.press("Escape");
    await expect(dialogo).toHaveCount(0);
    await expect(page.getByTestId("senda-marchar")).toBeFocused();
    expect((await leerGuardado(page)).reloj).toBe(run.reloj);
    await evidencia(page, "escape-espera");
  });

  test("TC-937 a 1366×768 la confirmación sale junto a «Marchar» y «Marchar igualmente» marcha", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PORTATIL);
    const { run, l } = nocturna();
    await inyectar(page, run);
    await continuar(page);
    await elegirParada(page, l.paradaId);
    await page.getByTestId("senda-marchar").click();
    await junto(page, PORTATIL);
    await evidencia(page, "confirmacion-1366x768");
    await page.getByTestId("senda-marcha-noche-confirmar").click();
    await expect(page.getByTestId("senda-juego")).not.toHaveAttribute("data-fase", "mapa");
    expect((await leerGuardado(page)).reloj).toBeGreaterThan(run.reloj);
    await evidencia(page, "marcha-confirmada");
  });

  test("TC-938 [alternativo] al cambiar el tamaño de la ventana sigue dentro, y al cerrar la ventana de la parada desaparece", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PORTATIL);
    const { run, l } = nocturna();
    await inyectar(page, run);
    await continuar(page);
    await elegirParada(page, l.paradaId);
    await page.getByTestId("senda-marchar").click();
    await junto(page, PORTATIL);
    await page.setViewportSize(PEQUENA);
    await junto(page, PEQUENA);
    // Aún más baja que la de Miki: nunca se sale de la ventana.
    const baja = { width: 1024, height: 600 };
    await page.setViewportSize(baja);
    const dialogo = page.getByTestId("senda-marcha-noche");
    await expect(dialogo).toBeVisible();
    await expect.poll(async () => dentro(await caja(dialogo), baja), { timeout: 5_000 }).toBe(true);
    await evidencia(page, "confirmacion-1024x600");
    await page.setViewportSize(PEQUENA);
    await page.getByTestId("senda-mapa-detalle").getByRole("button", { name: "Cerrar" }).click();
    await expect(dialogo).toHaveCount(0);
    expect((await leerGuardado(page)).reloj).toBe(run.reloj);
    await evidencia(page, "cerrar-la-parada-quita-la-confirmacion");
  });
});
