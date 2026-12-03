// EXPERIMENTO EXP-CARTUCHO (rama perfectday/exp-cartucho; DEC-086, DEC-087): la pantalla de combate con la
// dirección «Cartucho isométrico» sobre el tablero isométrico (vista por defecto de la rama). Captura, en una
// partida normal y en una batalla de La Senda: el inicio, «Mover» elegido (sombra en la iniciativa), un ataque
// con su pronóstico en bocadillo y la ficha de unidad abierta. Comprueba de paso que la cámara, el menú
// contextual, la columna de iniciativa y la sombra están. Evidencias en tests/evidence/<fecha>/EXP-CARTUCHO/.
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA } from "./evidence";
import { conPrimeraParada, desplegarTodas, inyectar, marchar, nueva } from "./senda-fixtures";
import { jugadaIa } from "./ajustes";

type Cell = readonly [number, number];

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = join(ROOT, "tests/evidence", FECHA, "EXP-CARTUCHO");
const CARGA = { timeout: 60_000 };

async function foto(page: Page, nombre: string): Promise<void> {
  mkdirSync(DIR, { recursive: true });
  await page.screenshot({ path: join(DIR, `${nombre}.png`) });
}

const tablero = (page: Page) => page.getByTestId("tablero");

async function miTurno(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
}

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

/** Inicio, «Mover» con su sombra, ataque con pronóstico y ficha; `prefijo` distingue partida y senda. */
async function recorrido(page: Page, prefijo: string): Promise<void> {
  await miTurno(page);
  // Cámara y piezas de la pantalla.
  await expect(page.getByTestId("camara")).toBeVisible();
  await expect(page.getByTestId("pila")).toHaveAttribute("data-orientacion", "vertical");
  await expect(page.getByTestId("combate-botonera")).toBeVisible();
  await page.mouse.move(2, 2);
  await foto(page, `${prefijo}-01-inicio`);

  // «Mover» (si la activa no puede, se pasa turno): la sombra aparece en la columna de iniciativa.
  for (let i = 0; i < 8; i++) {
    if (
      (await page.locator('.accion[data-accion="mover"]').getAttribute("data-disponible")) ===
      "true"
    )
      break;
    await page.getByTestId("accion-esperar").click();
    await miTurno(page);
  }
  await page.getByTestId("accion-mover").click();
  await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
  await expect(page.getByTestId("pila-fantasma")).toHaveCount(1);
  await page.mouse.move(2, 2);
  await foto(page, `${prefijo}-02-mover-sombra`);
  await page.getByTestId("accion-mover").click(); // deselecciona

  // Ataque: jugadas de la IA hasta que un arma de la activa tenga un objetivo al alcance.
  let objetivo: Cell | null = null;
  for (let i = 0; i < 60 && !objetivo; i++) {
    await miTurno(page);
    const armas = page.locator('.cc-menu .accion[data-tipo="arma"] > button');
    const n = await armas.count();
    for (let k = 0; k < n && !objetivo; k++) {
      const b = armas.nth(k);
      if (await b.isDisabled()) continue;
      await b.click();
      const obj = await celdas(page, "objetivo");
      if (obj[0]) objetivo = obj[0];
      else await b.click();
    }
    if (objetivo) break;
    const antes = await enviadas(page);
    await jugadaIa(page);
    await expect.poll(() => enviadas(page)).toBe(antes + 1);
  }
  expect(objetivo).not.toBeNull();
  const p = await punto(page, objetivo as Cell);
  await page.mouse.move(p.x, p.y);
  await expect(page.getByTestId("cc-bocadillo")).toBeVisible();
  await expect(page.getByTestId("pronostico")).toBeVisible();
  await expect(page.getByTestId("pila-fantasma")).toHaveCount(1);
  await foto(page, `${prefijo}-03-ataque-pronostico`);

  // Ficha de la unidad activa (tecla F, como «Ficha completa»).
  await page.mouse.move(2, 2);
  await page.keyboard.press("f");
  await page.waitForTimeout(300);
  await foto(page, `${prefijo}-04-ficha`);
  await page.keyboard.press("Escape");

  // Cámara: acercar y foto de detalle.
  await page.getByTestId("camara-acercar").click();
  await page.getByTestId("camara-acercar").click();
  await page.mouse.move(2, 2);
  await foto(page, `${prefijo}-05-zoom`);
  await page.getByTestId("camara-encuadrar").click();
}

test.describe("EXP-CARTUCHO combate (experimento)", () => {
  test("EXP-CARTUCHO partida normal: inicio, mover, ataque con pronóstico y ficha", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40&ejercito=soldier,lancer,archer");
    await recorrido(page, "partida");
  });

  test("EXP-CARTUCHO La Senda: inicio, mover, ataque con pronóstico y ficha", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1600, height: 900 });
    await inyectar(page, desplegarTodas(marchar(conPrimeraParada("batalla", nueva()))));
    await page.goto("/?modo=senda&anim=0&ia=40");
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("medidor-tramo")).toBeVisible(CARGA);
    await recorrido(page, "senda");
  });
});
