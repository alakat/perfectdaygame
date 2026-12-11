// DEC-094: pantalla de título «mesa de guerra» (mockup «Portada D: mesa de guerra — más oscuro», elegido por Miki el
// 2026-12-08). Fondo `escena-titulo-mesa` a pantalla completa, logotipo sobre el estandarte vacío y menú de consola
// de seis placas a la izquierda, sobre la madera lisa. Casos TC-910..TC-915 (TC-916 es el unitario de la lógica).
// Evidencias en tests/evidence/<fecha>/EXP-ARTE/<TC>/ y copia para revisión en okf/arte/exp-arte/t-<TC>-NN-*.png
// (PD_CAPTURAS cambia esa carpeta; el worktree la apunta al checkout principal).
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA, tcDe } from "./evidence";
import { marchar, nueva, inyectar } from "./senda-fixtures";

const CARGA = { timeout: 60_000 };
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
      copyFileSync(path, join(CAPTURAS, `t-${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

test.use({ viewport: { width: 1600, height: 900 } });

const PRINCIPAL = [
  "portada-continuar-senda",
  "senda",
  "portada-reto",
  "portada-escaramuza",
  "portada-en-linea",
  "portada-opciones",
] as const;

/** Espera a que las imágenes hayan cargado y deja el ratón donde no seleccione nada. */
async function quieto(page: Page): Promise<void> {
  await page.mouse.move(1590, 890);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.waitForTimeout(150);
}

async function caja(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error("sin caja");
  return b;
}

const solapan = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Escala «cover» de la escena de 1600×900 en la ventana actual. */
async function escala(page: Page): Promise<number> {
  const v = page.viewportSize();
  if (!v) throw new Error("sin viewport");
  return Math.max(v.width / 1600, v.height / 900);
}

/** El menú cae sobre la madera lisa (x < 540, y > 260 de la imagen) y el logotipo sobre el estandarte. */
async function composicionCorrecta(page: Page): Promise<void> {
  const v = page.viewportSize();
  if (!v) throw new Error("sin viewport");
  const s = await escala(page);
  const escena = await caja(page.getByTestId("portada-escena"));
  expect(escena.x).toBe(0);
  expect(escena.y).toBe(0);
  expect(escena.width).toBe(v.width);
  expect(escena.height).toBe(v.height);
  const menu = await caja(page.getByTestId("portada-menu"));
  expect(menu.x).toBeGreaterThanOrEqual(0);
  expect(menu.x + menu.width).toBeLessThanOrEqual(540 * s);
  expect(menu.y + menu.height).toBeLessThanOrEqual(v.height);
  const logo = await caja(page.locator('[data-objeto="logo-perfectday"]'));
  expect(solapan(logo, menu)).toBe(false);
  expect(logo.width / v.width).toBeGreaterThan(0.33);
  expect(logo.width / v.width).toBeLessThan(0.5);
  // Las placas no se solapan entre sí y caben en la ventana.
  const placas = await Promise.all(PRINCIPAL.map((id) => caja(page.getByTestId(id))));
  for (let i = 1; i < placas.length; i++) {
    const a = placas[i - 1];
    const b = placas[i];
    if (!a || !b) continue;
    expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
  }
  // Sin barra de desplazamiento horizontal.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    v.width,
  );
}

test.describe("DEC-094 pantalla de título «mesa de guerra»", () => {
  test("TC-910 portada con senda guardada: escena, logotipo en el estandarte, seis placas y CONTINUAR seleccionada", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, marchar(nueva()));
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toHaveAttribute("data-portada", "titulo");
    await expect(page.getByTestId("portada-escena")).toHaveAttribute(
      "data-escena",
      "escena-titulo-mesa",
    );
    await expect(page.locator('[data-objeto="logo-perfectday"]')).toBeVisible();
    for (const id of PRINCIPAL) await expect(page.getByTestId(id)).toBeVisible();
    await expect(page.getByTestId("portada-menu")).toContainText(
      /CONTINUAR.*NUEVA SENDA.*RETO DIARIO.*ESCARAMUZA.*EN LÍNEA.*OPCIONES/i,
    );
    // Fuera: lema, cinta, iconos del menú y ventanas laterales.
    await expect(page.getByText("Remake táctico")).toHaveCount(0);
    await expect(
      page.locator(".portada-logo-cinta, .portada-ventanas, .portada-opcion-icono"),
    ).toHaveCount(0);
    // CONTINUAR seleccionada y con el foco; el sello del modo de la senda guardada.
    const continuar = page.getByTestId("portada-continuar-senda");
    await expect(continuar).toHaveAttribute("aria-current", "true");
    await expect(continuar).toBeFocused();
    await expect(page.getByTestId("portada-senda-guardada")).toBeVisible();
    await expect(page.getByTestId("portada-sello-modo")).toHaveAttribute("data-modo", "permanente");
    await quieto(page);
    await composicionCorrecta(page);
    await evidencia(page, "portada-titulo");
    // Pasar el ratón por una placa la selecciona (borde brillante y flecha).
    await page.getByTestId("portada-escaramuza").hover();
    await expect(page.getByTestId("portada-escaramuza")).toHaveAttribute("aria-current", "true");
    await expect(continuar).not.toHaveAttribute("aria-current", "true");
    await evidencia(page, "hover-escaramuza");
    await continuar.click();
    await expect(page.getByTestId("senda-juego")).toBeVisible(CARGA);
  });

  test("TC-911 sin senda guardada: CONTINUAR se ve deshabilitada y el foco inicial pasa a NUEVA SENDA", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toBeVisible();
    const continuar = page.getByTestId("portada-continuar-senda");
    await expect(continuar).toBeVisible();
    await expect(continuar).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByTestId("portada-senda-guardada")).toHaveCount(0);
    await expect(page.getByTestId("senda")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("senda")).toBeFocused();
    await quieto(page);
    await evidencia(page, "sin-senda");
    // Ni el ratón la selecciona ni el clic hace nada.
    await expect(continuar).toBeDisabled(); // aria-disabled
    await continuar.hover({ force: true });
    await expect(continuar).not.toHaveAttribute("aria-current", "true");
    await continuar.click({ force: true });
    await expect(page.getByTestId("inicio")).toBeVisible();
    // NUEVA SENDA entra en La Senda.
    await page.getByTestId("senda").click();
    await expect(page.getByTestId("senda-nueva")).toBeVisible(CARGA);
  });

  test("TC-912 submenús: Escaramuza (práctica, hot-seat, puzles, Volver) y Opciones (tutorial, enciclopedia)", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/");
    await page.getByTestId("portada-escaramuza").click();
    const menu = page.getByTestId("portada-menu");
    await expect(menu).toHaveAttribute("data-vista", "escaramuza");
    for (const id of ["iniciar-practica", "iniciar-hotseat", "puzles", "portada-volver"])
      await expect(page.getByTestId(id)).toBeVisible();
    await expect(page.getByTestId("senda")).toHaveCount(0);
    // El foco sigue a la selección (la primera, o la que quede bajo el ratón al abrir).
    await expect(menu.locator('[aria-current="true"]')).toBeFocused();
    await quieto(page);
    await evidencia(page, "submenu-escaramuza");
    // «Volver» regresa con ESCARAMUZA seleccionada.
    await page.getByTestId("portada-volver").click();
    await expect(menu).toHaveAttribute("data-vista", "principal");
    await expect(page.getByTestId("portada-escaramuza")).toHaveAttribute("aria-current", "true");
    // Opciones y Esc.
    await page.getByTestId("portada-opciones").click();
    await expect(menu).toHaveAttribute("data-vista", "opciones");
    await expect(page.getByTestId("tutorial")).toBeVisible();
    await expect(page.getByTestId("enciclopedia")).toBeVisible();
    await quieto(page);
    await evidencia(page, "submenu-opciones");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("data-vista", "principal");
    await expect(page.getByTestId("portada-opciones")).toHaveAttribute("aria-current", "true");
    // Práctica contra la IA desde el submenú arranca la partida.
    await page.getByTestId("portada-escaramuza").click();
    await page.getByTestId("iniciar-practica").click();
    await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "practica", CARGA);
  });

  test("TC-913 teclado como en una consola: ↑/↓ mueven, Enter elige, Esc cierra ventanas y submenús", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/");
    await expect(page.getByTestId("senda")).toBeFocused();
    await page.keyboard.press("ArrowUp"); // salta CONTINUAR (deshabilitada) y da la vuelta
    await expect(page.getByTestId("portada-opciones")).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("senda")).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("portada-reto")).toHaveAttribute("aria-current", "true");
    // RETO DIARIO abre su ventana con el estado, la racha y «Jugar».
    await page.keyboard.press("Enter");
    const reto = page.getByTestId("portada-reto-ventana");
    await expect(reto).toBeVisible();
    await expect(reto.getByTestId("reto-portada")).toBeVisible();
    await expect(reto.getByTestId("reto-diario")).toBeVisible();
    await quieto(page);
    await evidencia(page, "ventana-reto");
    await page.keyboard.press("Escape");
    await expect(reto).toHaveCount(0);
    await expect(page.getByTestId("portada-reto")).toBeFocused();
    // EN LÍNEA: ventana con la cuenta (proveedor falso del servidor de test) o el aviso.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("portada-en-linea")).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Enter");
    const enLinea = page.getByTestId("portada-en-linea-ventana");
    await expect(enLinea).toBeVisible();
    await expect(
      enLinea
        .getByTestId("login")
        .or(enLinea.getByTestId("cuenta-cargando"))
        .or(enLinea.getByTestId("online-no-disponible"))
        .first(),
    ).toBeVisible();
    await quieto(page);
    await evidencia(page, "ventana-en-linea");
    await page.keyboard.press("Escape");
    await expect(enLinea).toHaveCount(0);
    // Submenú con teclado: ESCARAMUZA → Enter → Esc.
    await page.keyboard.press("ArrowUp");
    await expect(page.getByTestId("portada-escaramuza")).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("portada-menu")).toHaveAttribute("data-vista", "escaramuza");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("iniciar-hotseat")).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("portada-menu")).toHaveAttribute("data-vista", "principal");
    // Enter sobre NUEVA SENDA navega.
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(page.getByTestId("senda")).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("senda-nueva")).toBeVisible(CARGA);
  });

  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
  ] as const)
    test(`TC-914 a ${w}×${h} la escena cubre la pantalla y nada se solapa`, async ({
      page,
      evidencia,
    }) => {
      await page.setViewportSize({ width: w, height: h });
      await inyectar(page, marchar(nueva()));
      await page.goto("/");
      await expect(page.getByTestId("inicio")).toHaveAttribute("data-portada", "titulo");
      await quieto(page);
      await composicionCorrecta(page);
      await evidencia(page, `portada-${w}x${h}`);
    });

  test("TC-914 en pantalla estrecha (390×844) el menú va centrado y se puede usar", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toBeVisible();
    for (const id of PRINCIPAL) await expect(page.getByTestId(id)).toBeVisible();
    await expect(page.locator('[data-objeto="logo-perfectday"]')).toBeVisible();
    const menu = await caja(page.getByTestId("portada-menu"));
    expect(Math.abs(menu.x + menu.width / 2 - 195)).toBeLessThan(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    await quieto(page);
    await evidencia(page, "portada-estrecha");
    await page.getByTestId("portada-escaramuza").click();
    await expect(page.getByTestId("iniciar-hotseat")).toBeVisible();
  });

  test("TC-915 respaldo (DEC-091): sin escena de título, la escena anterior; sin ningún asset, el diorama procedural", async ({
    page,
    evidencia,
  }) => {
    await page.route("**/arte/titulo/**", (r) => r.abort());
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toHaveAttribute("data-portada", "portada");
    await expect(page.getByTestId("portada-escena")).toHaveAttribute(
      "data-escena",
      "escena-portada",
    );
    await expect(page.locator('[data-objeto="logo-perfectday"]')).toBeVisible();
    for (const id of PRINCIPAL) await expect(page.getByTestId(id)).toBeVisible();
    await quieto(page);
    await evidencia(page, "respaldo-escena-portada");
    await page.unroute("**/arte/titulo/**");
    await page.route("**/arte/**", (r) => r.abort());
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toHaveAttribute("data-portada", "procedural");
    await expect(page.locator(".portada-logo-titulo")).toBeVisible();
    await expect(page.locator(".portada-diorama")).toBeVisible();
    for (const id of PRINCIPAL) await expect(page.getByTestId(id)).toBeVisible();
    await quieto(page);
    await evidencia(page, "respaldo-procedural");
  });
});
