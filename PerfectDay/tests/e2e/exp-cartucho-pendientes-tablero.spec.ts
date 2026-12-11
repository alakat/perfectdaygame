// Pendientes de la prueba del Cartucho isométrico (okf/plan/PENDIENTES-exp-cartucho.md) en el tablero:
// P-01 menú contextual del despliegue abajo a la derecha de la unidad (TC-920, TC-921), P-02 marca de la unidad
// activa (TC-922, TC-923), P-08 sin etiquetas «A1», «B2» sobre las unidades (TC-924) y P-09 estados visibles en el
// tablero y en la ventana de la unidad, con popup al pasar el ratón, tocar o enfocar (TC-925..TC-927). TC-928 y TC-929 son los unitarios
// (apps/client/test/exp-cartucho-pendientes.test.ts). Evidencias en tests/evidence/<fecha>/EXP-CARTUCHO/<TC>/ y copia
// para revisión en okf/arte/exp-arte/pt-<TC>-NN-*.png (PD_CAPTURAS cambia esa carpeta).
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA, tcDe } from "./evidence";
import { batallaConEstados, sendaEnBatalla } from "./estados-fixtures";
import {
  conPlazas,
  conPrimeraParada,
  continuar,
  inyectar,
  inyectarBatalla,
  marchar,
  nueva,
} from "./senda-fixtures";

const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");
const PRACTICA = "/?modo=practica&semilla=7&ia=40&ejercito=soldier,goliath,archer,mage";

const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, "EXP-CARTUCHO", tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const nombre = `${String(n).padStart(2, "0")}-${paso}.png`;
      const path = join(dir, nombre);
      await page.waitForTimeout(200);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `pt-${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

test.use({ viewport: { width: 1600, height: 900 } });

type Caja = { x: number; y: number; width: number; height: number };

async function caja(l: Locator): Promise<Caja> {
  const b = await l.boundingBox();
  if (!b) throw new Error("sin caja");
  return b;
}

const solapan = (a: Caja, b: Caja) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function dentroDeLaVentana(page: Page, b: Caja): Promise<void> {
  const v = page.viewportSize();
  if (!v) throw new Error("sin viewport");
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(v.width);
  expect(b.y + b.height).toBeLessThanOrEqual(v.height);
}

async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
}

interface Marca {
  readonly unidad: string;
  readonly flecha: { x: number; y: number };
  readonly pies: { x: number; y: number };
  readonly anillo: { ancho: number; alto: number };
  readonly animada: boolean;
}

const marca = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __pdMarcaActiva?: () => Marca | null }).__pdMarcaActiva?.() ?? null,
  );

/** Id de la unidad activa según la ventana de la unidad (con el ratón fuera del tablero). */
async function activa(page: Page): Promise<string> {
  await page.mouse.move(2, 2);
  const panel = page.locator('.panel-unidad[data-activa="true"]');
  await expect(panel).toBeVisible(CARGA);
  return (await panel.getAttribute("data-unidad")) ?? "";
}

async function alejar(page: Page, veces: number): Promise<void> {
  for (let i = 0; i < veces; i++) await page.getByTestId("camara-alejar").click();
}

// ---- P-01 ----------------------------------------------------------------------------------------

async function abrirDespliegue(page: Page): Promise<void> {
  await inyectar(page, conPlazas(marchar(conPrimeraParada("batalla", nueva())), 3));
  await continuar(page);
  await expect(page.getByTestId("senda-despliegue")).toBeVisible(CARGA);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
}

/** Pulsa la pieza propia y comprueba que el menú sale abajo a la derecha sin taparla ni salirse de la ventana. */
async function menuDe(page: Page, pieza: Locator): Promise<{ menu: Caja; pieza: Caja }> {
  await pieza.click();
  const ancla = page.getByTestId("cdp-menu-ancla");
  await expect(ancla).toBeVisible();
  await expect(page.getByTestId("senda-menu-quitar")).toBeVisible();
  await page.waitForTimeout(100);
  const m = await caja(ancla.locator(".cdp-menu"));
  const p = await caja(pieza);
  await dentroDeLaVentana(page, m);
  expect(solapan(m, p)).toBe(false);
  return { menu: m, pieza: p };
}

test.describe("P-01 menú contextual del despliegue", () => {
  test("TC-920 el menú sale de lo más bajo y a la derecha de la unidad y se despliega hacia abajo", async ({
    page,
    evidencia,
  }) => {
    await abrirDespliegue(page);
    const piezas = page.locator('[data-testid^="senda-colocar-"]');
    expect(await piezas.count()).toBeGreaterThan(0);
    const { menu, pieza } = await menuDe(page, piezas.first());
    const ancla = page.getByTestId("cdp-menu-ancla");
    await expect(ancla).toHaveAttribute("data-lado", "derecha");
    await expect(ancla).toHaveAttribute("data-subido", "false");
    // Arranca a la derecha del centro de la unidad y por debajo de sus pies: no tapa a la unidad ni lo de encima.
    expect(menu.x).toBeGreaterThan(pieza.x + pieza.width / 2);
    expect(menu.y).toBeGreaterThanOrEqual(pieza.y + pieza.height - 2);
    await evidencia(page, "menu-abajo-derecha");
    // Con otra pieza señalada, el menú la sigue con la misma regla.
    if ((await piezas.count()) > 1) {
      await piezas.first().click(); // deselecciona
      const otra = await menuDe(page, piezas.nth(1));
      expect(otra.menu.y).toBeGreaterThanOrEqual(otra.pieza.y + otra.pieza.height - 2);
      await evidencia(page, "menu-otra-unidad");
    }
  });

  test("TC-921 cerca del borde de una ventana pequeña el menú se recoloca sin salirse de la pantalla", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1024, height: 640 });
    await abrirDespliegue(page);
    // Con zoom, la pieza más baja de la pantalla deja poco sitio debajo.
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Acercar" }).click();
    const piezas = page.locator('[data-testid^="senda-colocar-"]');
    const n = await piezas.count();
    let baja = 0;
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      const b = await piezas.nth(i).boundingBox();
      if (b && b.y + b.height < 640 && b.y > 0 && b.y > maxY) {
        maxY = b.y;
        baja = i;
      }
    }
    const { menu } = await menuDe(page, piezas.nth(baja));
    await dentroDeLaVentana(page, menu);
    const ancla = page.getByTestId("cdp-menu-ancla");
    const lado = await ancla.getAttribute("data-lado");
    const subido = await ancla.getAttribute("data-subido");
    test
      .info()
      .annotations.push({ type: "recolocacion", description: `${lado}, subido=${subido}` });
    await evidencia(page, "menu-recolocado");
  });
});

// ---- P-02 ----------------------------------------------------------------------------------------

test.describe("P-02 marca de la unidad activa", () => {
  test("TC-922 flecha dorada sobre la cabeza y anillo a los pies de la activa, legible con cualquier zoom", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto(`${PRACTICA}&anim=0`);
    await listo(page);
    const id = await activa(page);
    const m = await marca(page);
    expect(m?.unidad).toBe(id);
    // La punta de la flecha va sobre la cabeza (más de medio sprite por encima de los pies) y centrada.
    expect(Math.abs((m?.flecha.x ?? 0) - (m?.pies.x ?? 1e9))).toBeLessThan(1);
    expect((m?.pies.y ?? 0) - (m?.flecha.y ?? 0)).toBeGreaterThan(60);
    // El anillo es más ancho que la base de bando y el aro (rodea a la unidad).
    expect(m?.anillo.ancho ?? 0).toBeGreaterThan(70);
    // Sin animaciones (anim=0) la marca es fija.
    expect(m?.animada).toBe(false);
    await evidencia(page, "activa-encuadre");
    // Zoom con la rueda sobre la activa (la cámara acerca alrededor del puntero).
    const pos = (await page.getByTestId("unidad-activa").getAttribute("data-pos")) ?? "0,0";
    const [cx, cy] = pos.split(",").map(Number);
    const p = await page.evaluate(
      ([x, y]) =>
        (
          window as unknown as {
            __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
          }
        ).__pdTablero?.cellToClient(x ?? 0, y ?? 0) ?? null,
      [cx, cy] as const,
    );
    if (!p) throw new Error("sin casilla");
    await page.mouse.move(p.x, p.y - 40);
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, -120);
      await page.waitForTimeout(60);
    }
    await page.mouse.move(2, 2);
    await evidencia(page, "activa-zoom-cerca");
    await alejar(page, 7);
    await evidencia(page, "activa-zoom-lejos");
    // Tras una acción, la marca pasa a la nueva activa.
    await page.getByTestId("accion-terminar").click();
    await listo(page);
    const otra = await activa(page);
    expect((await marca(page))?.unidad).toBe(otra);
  });

  test("TC-923 la marca bota y late con animaciones, y queda fija con movimiento reducido", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto(`${PRACTICA}&anim=1`);
    await listo(page);
    expect((await marca(page))?.animada).toBe(true);
    const y1 = (await marca(page))?.flecha.y ?? 0;
    await page.waitForTimeout(330);
    const y2 = (await marca(page))?.flecha.y ?? 0;
    expect(Math.abs(y2 - y1)).toBeGreaterThan(0.5);
    await evidencia(page, "activa-animada");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await listo(page);
    const r1 = await marca(page);
    expect(r1?.animada).toBe(false);
    await page.waitForTimeout(330);
    expect((await marca(page))?.flecha.y).toBe(r1?.flecha.y);
    await evidencia(page, "activa-movimiento-reducido");
  });
});

// ---- P-08 ----------------------------------------------------------------------------------------

test.describe("P-08 sin etiquetas sobre las unidades", () => {
  test("TC-924 sin «A1», «B2» en el tablero; registro, iniciativa y ventana nombran por nombre y señalan en el tablero", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto(`${PRACTICA}&anim=0`);
    await listo(page);
    const etiquetas = await page.evaluate(
      () =>
        (window as unknown as { __pdEtiquetas?: () => readonly string[] }).__pdEtiquetas?.() ??
        null,
    );
    expect(etiquetas).toEqual([]);
    await page.getByTestId("accion-terminar").click();
    await listo(page);
    const codigo = /\b[AB]\d\b/;
    // Registro: nombres sin código, con el id en data-unidad.
    await page.getByTestId("cc-registro-desplegar").click();
    const lineas = await page.getByTestId("registro-linea").allTextContents();
    expect(lineas.length).toBeGreaterThan(0);
    for (const l of lineas) expect(l).not.toMatch(codigo);
    // Iniciativa: frases accesibles sin código.
    const tl = await page
      .getByTestId("tl-lista-entrada")
      .evaluateAll((els) =>
        els.map(
          (e) =>
            e.textContent +
            " " +
            (e.querySelector("[aria-label]")?.getAttribute("aria-label") ?? ""),
        ),
      );
    for (const t of tl) expect(t).not.toMatch(codigo);
    // Ventana de la unidad: sin código.
    expect(await page.locator(".panel-unidad").innerText()).not.toMatch(codigo);
    // Pasar el ratón por un nombre del registro señala esa unidad en el tablero (correspondencia).
    const nombre = page.locator('[data-testid="registro-unidad"][data-bando="rival"]').last();
    const id = (await nombre.getAttribute("data-unidad")) ?? "";
    expect(id).toMatch(/^[AB]\d$/);
    await nombre.hover();
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-hover", id);
    await evidencia(page, "registro-senala-en-tablero");
    await page.mouse.move(2, 2);
    await page.getByTestId("cc-registro-desplegar").click();
    await evidencia(page, "tablero-sin-etiquetas");
  });
});

// ---- P-09 ----------------------------------------------------------------------------------------

/** Batalla de La Senda con «Marchito» en la compañía y cinco estados en B1 (registro del núcleo). */
async function batallaConMarchito(page: Page): Promise<void> {
  const run = sendaEnBatalla();
  const { registro } = batallaConEstados(run, {
    A1: ["state.senda_marchito"],
    A2: ["state.senda_marchito"],
    A3: ["state.senda_marchito"],
    B1: [
      "state.senda_sangrado",
      "state.senda_escudo_roto",
      "state.senda_lastre",
      "state.senda_veneno_fuerte",
      "state.senda_coraza_arcana",
    ],
  });
  await inyectarBatalla(page, { run, registro });
  await page.goto("/?modo=senda&anim=0&ia=40");
  await page.getByTestId("senda-continuar").click();
  await listo(page);
  await page.mouse.move(2, 2);
}

test.describe("P-09 estados visibles", () => {
  test("TC-925 «Marchito» se ve junto a la mini y en la ventana de la unidad, con popup de efecto, valor y duración", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    await batallaConMarchito(page);
    const id = await activa(page);
    expect(id).toMatch(/^A\d$/);
    // Tablero: icono de Marchito junto a la mini de la activa.
    const enTablero = page.locator(`[data-testid="cc-estados"][data-unidad="${id}"]`);
    await expect(enTablero).toBeVisible();
    await expect(
      enTablero.locator('[data-testid="estado-icono"][data-estado="state.senda_marchito"] img'),
    ).toHaveAttribute("data-arte", "state.senda_marchito");
    await evidencia(page, "marchito-tablero");
    await enTablero.getByTestId("estado-icono").first().hover();
    const tip = page.getByTestId("ayuda").filter({ hasText: "Marchito" });
    await expect(tip).toBeVisible();
    await expect(tip).toContainText("Fuerza (FUE) −2");
    await expect(tip).toContainText("Ataque (ATQ) −1");
    await expect(tip).toContainText(/Quedan \d+ UT \(hasta la UT \d+\)/);
    await dentroDeLaVentana(page, await caja(tip));
    await evidencia(page, "marchito-popup-tablero");
    // Ventana de la unidad: icono con nombre y UT; su popup dice lo mismo.
    await page.mouse.move(2, 2);
    const ventana = page.getByTestId("pu-estados");
    await expect(ventana).toBeVisible();
    await expect(ventana).toContainText(/Marchito \d+ UT/);
    await ventana.getByTestId("estado-icono").first().hover();
    await expect(page.getByTestId("ayuda").filter({ hasText: "Fuerza (FUE) −2" })).toBeVisible();
    await evidencia(page, "marchito-ventana-popup");
  });

  test("TC-926 con más de tres estados el tablero enseña tres iconos y «+N», cuyo popup lista el resto; sin estados, nada", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    await batallaConMarchito(page);
    const b1 = page.locator('[data-testid="cc-estados"][data-unidad="B1"]');
    await expect(b1).toBeVisible();
    await expect(b1.getByTestId("estado-icono")).toHaveCount(3);
    const mas = b1.getByTestId("estados-mas");
    await expect(mas).toHaveAttribute("data-resto", "2");
    await expect(mas).toHaveText("+2");
    // Las unidades rivales sin estados no llevan iconos.
    await expect(page.locator('[data-testid="cc-estados"][data-unidad="B2"]')).toHaveCount(0);
    // DEC-121 (ola 5): los botones acercan hacia el centro de la zona útil y la columna de estados de B1 (arriba)
    // acababa bajo la cabecera de la senda; se acerca con la rueda sobre B1, que la deja fija en pantalla.
    const caja = await b1.boundingBox();
    if (!caja) throw new Error("sin caja de B1");
    await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height + 24);
    for (let i = 0; i < 3; i++) {
      await page.mouse.wheel(0, -120);
      await page.waitForTimeout(50);
    }
    await page.mouse.move(2, 2);
    await evidencia(page, "b1-tres-y-mas");
    await b1.getByTestId("estados-mas").hover();
    const tip = page.getByTestId("ayuda").filter({ hasText: "2 estados más" });
    await expect(tip).toBeVisible();
    await expect(tip).toContainText("Veneno fuerte");
    await expect(tip).toContainText("Coraza arcana");
    await evidencia(page, "b1-popup-mas");
    // Un estado periódico explica su porcentaje y su próximo efecto.
    await b1.getByTestId("estado-icono").first().hover();
    const sangrado = page.getByTestId("ayuda").filter({ hasText: "Sangrado" });
    await expect(sangrado).toContainText(/Pierde el 5 % de su vida máxima cada 10 UT/);
    await expect(sangrado).toContainText(/Próximo efecto en \d+ UT/);
    await evidencia(page, "b1-popup-sangrado");
  });
});

test.describe("P-09 estados visibles en táctil y con teclado", () => {
  test.use({ hasTouch: true });

  test("TC-927 tocar un icono de estado abre su popup; con el teclado se abre al enfocarlo y Escape lo cierra", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    await batallaConMarchito(page);
    const id = await activa(page);
    const icono = page
      .locator(`[data-testid="cc-estados"][data-unidad="${id}"]`)
      .getByTestId("estado-icono")
      .first();
    await icono.tap();
    const tip = page.getByTestId("ayuda").filter({ hasText: "Marchito" });
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(/Quedan \d+ UT/);
    await evidencia(page, "marchito-tocado");
    await page.keyboard.press("Escape");
    await expect(tip).toHaveCount(0);
    // Teclado: el icono de la ventana de la unidad es una parada de tabulador con su popup.
    const ancla = page.getByTestId("pu-estados").locator(".pd-ayuda-ancla").first();
    await ancla.focus();
    await expect(page.getByTestId("ayuda").filter({ hasText: "Fuerza (FUE) −2" })).toBeVisible();
    await evidencia(page, "marchito-teclado");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("ayuda")).toHaveCount(0);
  });
});
