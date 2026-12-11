// EXP-CARTUCHO (rama perfectday/exp-cartucho; DEC-086 regla 5 modificada a petición de Miki, 2026-12-03): el menú
// de acciones ya no flota junto a la unidad activa (con zoom se salía de la vista y se perdía «Mover»): va fijo en la
// columna izquierda, encima de la ventana de la unidad señalada. Los conmutadores que había sobre la iniciativa
// (sonido, deshacer movimiento, zona de peligro, jugada de la IA, IA juega por mí, leyenda de iconos) pasan al menú
// «Ajustes» de la partida. TC-890..TC-893. Evidencias en tests/evidence/<fecha>/EXP-ARTE/<TC>/.
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA, tcDe } from "./evidence";
import { conPrimeraParada, desplegarTodas, inyectar, marchar, nueva } from "./senda-fixtures";
import { abrirAjustes, cerrarAjustes } from "./ajustes";

type Cell = readonly [number, number];
interface Caja {
  x: number;
  y: number;
  width: number;
  height: number;
}

const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PRACTICA = "/?modo=practica&semilla=7&anim=0&ia=40&ejercito=soldier,lancer,archer";

/** Evidencias del experimento en tests/evidence/<fecha>/EXP-ARTE/<TC>/ (captura de la ventana). */
const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const dir = join(ROOT, "tests/evidence", FECHA, "EXP-ARTE", tcDe(testInfo.title));
    mkdirSync(dir, { recursive: true });
    await use(async (page, paso) => {
      const path = join(dir, `${paso}.png`);
      await page.screenshot({ path });
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

const tablero = (page: Page) => page.getByTestId("tablero");
const botonera = (page: Page) => page.getByTestId("combate-botonera");

async function miTurno(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
}

async function caja(l: Locator): Promise<Caja> {
  const b = await l.boundingBox();
  if (!b) throw new Error("sin caja");
  return b;
}

const solapan = (a: Caja, b: Caja) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function celdas(page: Page, attr: "mover" | "objetivo"): Promise<Cell[]> {
  return JSON.parse(
    (await tablero(page).getAttribute(`data-resaltados-${attr}`)) ?? "[]",
  ) as Cell[];
}

async function punto(page: Page, c: Cell): Promise<{ x: number; y: number }> {
  return page.evaluate(([x, y]) => {
    const t = (
      window as unknown as {
        __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
      }
    ).__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
}

const enviadas = async (page: Page) =>
  Number(await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"));

async function posActiva(page: Page): Promise<Cell> {
  const pos = (await page.getByTestId("unidad-activa").getAttribute("data-pos")) ?? "0,0";
  const [x, y] = pos.split(",").map(Number);
  return [x ?? 0, y ?? 0];
}

/** Arrastra la cámara para que la unidad activa quede en (`x`, `y`) de la ventana. */
async function llevarActivaA(page: Page, x: number, y: number): Promise<void> {
  const p = await punto(page, await posActiva(page));
  // Se agarra el tablero en una zona libre de ventanas (centro del escenario) y se desplaza lo que haga falta.
  const marco = await caja(page.getByTestId("camara"));
  const ox = marco.x + marco.width / 2;
  const oy = marco.y + marco.height / 2;
  await page.mouse.move(ox, oy);
  await page.mouse.down();
  await page.mouse.move(ox + (x - p.x) / 2, oy + (y - p.y) / 2, { steps: 6 });
  await page.mouse.move(ox + (x - p.x), oy + (y - p.y), { steps: 6 });
  await page.mouse.up();
  await page.mouse.move(2, 2);
}

/**
 * El menú está fijo en la columna izquierda: dentro de la ventana, a la izquierda del escenario, encima de la
 * ventana de la unidad, sin tocar el registro, con «Mover» a la vista; devuelve su sitio (x, y y ancho: el alto
 * cambia con las acciones de cada unidad, el borde de arriba no).
 */
async function menuEnSuSitio(page: Page): Promise<Caja> {
  const vw = page.viewportSize() ?? { width: 0, height: 0 };
  await expect(botonera(page)).toBeVisible();
  await expect(page.getByTestId("accion-mover")).toBeInViewport({ ratio: 1 });
  const m = await caja(botonera(page));
  const u = await caja(page.locator(".cc-unidad"));
  const r = await caja(page.locator(".cc-registro .combate-registro"));
  expect(m.x).toBeLessThan(40);
  expect(m.y).toBeGreaterThanOrEqual(0);
  expect(m.y + m.height).toBeLessThanOrEqual(vw.height);
  // Encima de la unidad, en la misma columna, sin solaparse.
  expect(m.y + m.height).toBeLessThanOrEqual(u.y + 1);
  expect(Math.abs(m.x - u.x)).toBeLessThan(2);
  expect(solapan(m, r)).toBe(false);
  expect(solapan(u, r)).toBe(false);
  // Ni el chip superior lo tapa.
  expect(solapan(m, await caja(page.locator(".cc-chip")))).toBe(false);
  return { x: m.x, y: m.y, width: m.width, height: 0 };
}

async function zoom(page: Page): Promise<number> {
  return Number(await page.getByTestId("camara").getAttribute("data-zoom"));
}

/** Pulsa un botón de la cámara hasta que el zoom deje de cambiar (tope). */
async function hastaElTope(page: Page, boton: "camara-acercar" | "camara-alejar"): Promise<void> {
  let antes = -1;
  for (let i = 0; i < 20; i++) {
    const z = await zoom(page);
    if (z === antes) break;
    antes = z;
    await page.getByTestId(boton).click();
    await page.waitForTimeout(60);
  }
}

test.describe("EXP-CARTUCHO menú de acciones fijo y menú «Ajustes» (DEC-086 modificada)", () => {
  for (const vista of [
    { width: 1600, height: 900 },
    { width: 1280, height: 720 },
  ]) {
    test(`TC-890 el menú de acciones está fijo encima de la unidad con zoom al máximo, al mínimo y con la activa en un borde (${vista.width}×${vista.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const t = `${vista.width}x${vista.height}`;
      await page.setViewportSize(vista);
      await page.goto(PRACTICA);
      await miTurno(page);
      await page.mouse.move(2, 2);
      const base = await menuEnSuSitio(page);
      await evidencia(page, `${t}-01-inicio`);

      // Zoom al máximo: el menú no se mueve y «Mover» funciona.
      await hastaElTope(page, "camara-acercar");
      const zMax = await zoom(page);
      await page.mouse.move(2, 2);
      expect(await menuEnSuSitio(page)).toEqual(base);
      await page.getByTestId("accion-mover").click();
      await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
      await evidencia(page, `${t}-02-zoom-maximo-mover`);
      await page.getByTestId("accion-mover").click();

      // Zoom al mínimo.
      await hastaElTope(page, "camara-alejar");
      expect(await zoom(page)).toBeLessThan(zMax);
      await page.mouse.move(2, 2);
      expect(await menuEnSuSitio(page)).toEqual(base);
      await evidencia(page, `${t}-03-zoom-minimo`);

      // Con zoom al máximo y la unidad activa en el borde derecho y después bajo la columna izquierda.
      await hastaElTope(page, "camara-acercar");
      await llevarActivaA(page, vista.width - 230, vista.height / 2);
      expect(await menuEnSuSitio(page)).toEqual(base);
      await page.getByTestId("accion-mover").click();
      await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
      await evidencia(page, `${t}-04-activa-en-el-borde-derecho`);
      await page.getByTestId("accion-mover").click();
      await llevarActivaA(page, 60, vista.height / 2);
      expect(await menuEnSuSitio(page)).toEqual(base);
      await evidencia(page, `${t}-05-activa-bajo-el-menu`);

      // La acción se elige desde el menú y se juega en el tablero: mover a una casilla resaltada.
      await page.getByTestId("camara-encuadrar").click();
      await page.getByTestId("accion-mover").click();
      const destino = (await celdas(page, "mover")).at(-1) as Cell;
      const antes = await enviadas(page);
      const p = await punto(page, destino);
      await page.mouse.click(p.x, p.y);
      await expect.poll(() => enviadas(page)).toBeGreaterThan(antes);
      await page.mouse.move(2, 2);
      expect(await menuEnSuSitio(page)).toEqual(base);
    });
  }

  test("TC-890 en La Senda (cabecera alta) el menú de acciones también está fijo encima de la unidad (1280×720)", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await inyectar(page, desplegarTodas(marchar(conPrimeraParada("batalla", nueva()))));
    await page.goto("/?modo=senda&anim=0&ia=40");
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("medidor-tramo")).toBeVisible(CARGA);
    await miTurno(page);
    await page.mouse.move(2, 2);
    const base = await menuEnSuSitio(page);
    await evidencia(page, "senda-1280x720-01-inicio");
    await hastaElTope(page, "camara-acercar");
    await page.mouse.move(2, 2);
    expect(await menuEnSuSitio(page)).toEqual(base);
    await evidencia(page, "senda-1280x720-02-zoom-maximo");
  });

  test("TC-891 el menú «Ajustes» se abre y se cierra y cada conmutador funciona desde él", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(PRACTICA);
    await miTurno(page);
    // Sin conmutadores fuera del menú salvo la zona de peligro (A-09, DEC-100: a la vista, bajo «Ajustes»); la
    // iniciativa empieza justo debajo.
    await expect(page.getByTestId("ajustes-menu")).toHaveCount(0);
    for (const id of ["sonido", "pref-borrador", "ia-paso", "ia-por-mi"])
      await expect(page.getByTestId(id)).toHaveCount(0);
    await expect(page.getByTestId("zona-peligro")).toBeVisible();
    const boton = await caja(page.getByTestId("ajustes-abrir"));
    const peligro = await caja(page.getByTestId("zona-peligro"));
    const ini = await caja(page.locator(".cc-iniciativa"));
    expect(peligro.y - (boton.y + boton.height)).toBeLessThan(16);
    expect(ini.y - (peligro.y + peligro.height)).toBeLessThan(16);
    await expect(
      page.getByTestId("ajustes-abrir").locator('[data-icono="ui.accion.ajustes"]'),
    ).toHaveCount(1);
    await page.mouse.move(2, 2);
    await evidencia(page, "01-boton-ajustes");

    // Abrir: todos los controles, con sus data-testid.
    const menu = await abrirAjustes(page);
    for (const id of ["leyenda-abrir", "sonido", "pref-borrador", "ia-paso", "ia-por-mi"])
      await expect(menu.getByTestId(id)).toBeVisible();
    await expect(menu.getByTestId("zona-peligro")).toHaveCount(0); // A-09: fuera de «Ajustes»
    await evidencia(page, "02-menu-abierto");

    // Sonido.
    const sonido = menu.getByTestId("sonido");
    const silenciado = await sonido.getAttribute("data-silenciado");
    await sonido.click();
    await expect(sonido).not.toHaveAttribute("data-silenciado", silenciado ?? "");
    await sonido.click();
    await expect(sonido).toHaveAttribute("data-silenciado", silenciado ?? "");

    // Deshacer movimiento (preferencia guardada).
    const borrador = menu.getByTestId("pref-borrador");
    await expect(borrador).toHaveAttribute("aria-pressed", "true");
    await borrador.click();
    await expect(borrador).toHaveAttribute("aria-pressed", "false");
    expect(await page.evaluate(() => localStorage.getItem("pd.borrador"))).toBe("0");
    await borrador.click();
    await expect(borrador).toHaveAttribute("aria-pressed", "true");

    // Zona de peligro: su botón está fuera del menú (A-09); se cierra el menú, se conmuta y se vuelve a abrir.
    await cerrarAjustes(page);
    const zona = page.getByTestId("zona-peligro");
    await zona.click();
    await expect(zona).toHaveAttribute("aria-pressed", "true");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    await evidencia(page, "03-zona-de-peligro-encendida");
    await zona.click();
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await abrirAjustes(page);

    // Jugada de la IA.
    const antes = await enviadas(page);
    await menu.getByTestId("ia-paso").click();
    await expect.poll(() => enviadas(page)).toBeGreaterThan(antes);

    // Cerrar con el aspa y volver a abrir; cerrar con Escape.
    await menu.getByTestId("popup-cerrar").click();
    await expect(page.getByTestId("ajustes-menu")).toHaveCount(0);
    await miTurno(page);
    await abrirAjustes(page);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("ajustes-menu")).toHaveCount(0);

    // IA juega por mí: la partida avanza sola con el menú cerrado; se para desde el menú.
    await abrirAjustes(page);
    await page.getByTestId("ia-por-mi").check();
    await cerrarAjustes(page);
    const n = await enviadas(page);
    await expect.poll(() => enviadas(page), { timeout: 30_000 }).toBeGreaterThan(n + 1);
    await abrirAjustes(page);
    await page.getByTestId("ia-por-mi").uncheck();
    await expect(page.getByTestId("ia-por-mi")).not.toBeChecked();
    await evidencia(page, "04-ia-juega-por-mi-desmarcada");

    // Leyenda de iconos: el botón «?» cierra el menú y abre la leyenda.
    await page.getByTestId("leyenda-abrir").click();
    await expect(page.getByTestId("ajustes-menu")).toHaveCount(0);
    await expect(page.getByTestId("leyenda")).toBeVisible();
    await evidencia(page, "05-leyenda-desde-ajustes");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("leyenda")).toHaveCount(0);
  });

  test("TC-892 [alternativo] la tecla P conmuta la zona de peligro y la H abre la leyenda sin abrir el menú «Ajustes»", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(PRACTICA);
    await miTurno(page);
    await page.mouse.move(2, 2);
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    await expect(page.getByTestId("ajustes-menu")).toHaveCount(0);
    await expect(page.getByTestId("leyenda-peligro")).toBeVisible();
    await evidencia(page, "01-zona-con-p-sin-menu");
    // El estado se ve en su botón, a la vista (A-09, DEC-100: ya no está en el menú).
    await expect(page.getByTestId("zona-peligro")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await page.keyboard.press("h");
    await expect(page.getByTestId("leyenda")).toBeVisible();
    await expect(page.getByTestId("ajustes-menu")).toHaveCount(0);
    await evidencia(page, "02-leyenda-con-h-sin-menu");
    await page.keyboard.press("Escape");
  });

  test("TC-893 [alternativo] en el turno del rival el menú sigue en su sitio, en espera y con las acciones apagadas", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1600, height: 900 });
    // La IA tarda 4 s en cada jugada: deja ver el turno del rival.
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=4000&ejercito=soldier,lancer,archer");
    await miTurno(page);
    await page.mouse.move(2, 2);
    const base = await menuEnSuSitio(page);
    await expect(botonera(page)).not.toHaveClass(/cc-menu--espera/);
    // Se pasa turno hasta que juegue el rival.
    for (let i = 0; i < 8; i++) {
      await page.getByTestId("accion-terminar").click();
      const rival = await page
        .getByTestId("turno")
        .getAttribute("data-mi-turno")
        .then((v) => v === "false");
      if (rival) break;
      await miTurno(page);
    }
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "false");
    await expect(page.getByTestId("turno")).toHaveText(/Turno de la IA/);
    await expect(botonera(page)).toHaveClass(/cc-menu--espera/);
    expect(await menuEnSuSitio(page)).toEqual(base);
    await expect(page.getByTestId("accion-mover")).toBeDisabled();
    // «Jugada de la IA» también espera; el menú «Ajustes» se puede abrir igualmente.
    const menu = await abrirAjustes(page);
    await expect(menu.getByTestId("ia-paso")).toBeDisabled();
    await cerrarAjustes(page);
    await page.mouse.move(2, 2);
    await evidencia(page, "01-turno-del-rival-menu-en-espera");
  });
});
