// EXPERIMENTO EXP-ISO (rama perfectday/exp-tablero-isometrico; sin decisión registrada): el tablero de
// combate en vista isométrica detrás de `?vista=iso` (DEC-020: solo presentación). Captura el mismo momento
// de partida en cenital e isométrica y una batalla de La Senda, y juega un puzle de punta a punta en
// isométrica (clic exacto en mover y en el objetivo). Evidencias en tests/evidence/<fecha>/EXP-ISO/.
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA } from "./evidence";
import { conPrimeraParada, desplegarTodas, inyectar, marchar, nueva } from "./senda-fixtures";

type Cell = readonly [number, number];
type Vista = "cenital" | "iso";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = join(ROOT, "tests/evidence", FECHA, "EXP-ISO");
const CARGA = { timeout: 60_000 };
const RAPIDO = "anim=0&ia=0";
// EXP-CARTUCHO: la isométrica es la vista por defecto de la rama; la cenital se pide con `vista=cenital`.
const sufijo = (v: Vista) => (v === "iso" ? "&vista=iso" : "&vista=cenital");

async function foto(page: Page, nombre: string): Promise<void> {
  mkdirSync(DIR, { recursive: true });
  await page.screenshot({ path: join(DIR, `${nombre}.png`), fullPage: true });
  await page
    .locator(".marco-tablero")
    .screenshot({ path: join(DIR, `${nombre}-tablero.png`) })
    .catch(() => undefined);
}

const tablero = (page: Page) => page.getByTestId("tablero");

async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
}

async function celdas(page: Page, attr: "mover" | "objetivo" | "alcance"): Promise<Cell[]> {
  return JSON.parse(
    (await tablero(page).getAttribute(`data-resaltados-${attr}`)) ?? "[]",
  ) as Cell[];
}

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(([x, y]) => {
    const t = (
      window as unknown as {
        __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
      }
    ).__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
  await page.mouse.click(p.x, p.y);
}

/** Espera (pasando turnos) a una unidad que pueda mover y pinta su movimiento y la zona de peligro. */
async function moverYPeligro(page: Page): Promise<void> {
  for (let i = 0; i < 6; i++) {
    const mover = page.locator('.accion[data-accion="mover"]');
    if ((await mover.getAttribute("data-disponible")) === "true") break;
    await page.getByTestId("accion-esperar").click();
    await listo(page);
  }
  await page.getByTestId("accion-mover").click();
  await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
  await page.keyboard.press("p");
  await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
  await page.mouse.move(5, 5);
}

test.describe("EXP-ISO tablero isométrico (experimento)", () => {
  for (const vista of ["cenital", "iso"] as const) {
    test(`EXP-ISO hot-seat: el mismo momento en ${vista}`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/?modo=hotseat&semilla=7&${RAPIDO}${sufijo(vista)}`);
      await listo(page);
      await expect(tablero(page)).toHaveAttribute(
        "data-vista",
        vista === "iso" ? "isometrica" : "cenital",
      );
      await foto(page, `01-hotseat-inicio-${vista}`);
      await moverYPeligro(page);
      await foto(page, `02-hotseat-mover-y-peligro-${vista}`);
      // Mueve a la casilla más lejana de las que ofrece: el clic tiene que dar en ella exactamente.
      const destino = (await celdas(page, "mover")).at(-1) as Cell;
      const activa = await page.getByTestId("accion-ficha-completa").getAttribute("data-unidad");
      await clicCelda(page, destino);
      await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
      await expect(page.getByTestId("accion-motivo-mover")).toHaveText("Ya ha movido");
      expect(await page.getByTestId("accion-ficha-completa").getAttribute("data-unidad")).toBe(
        activa,
      );
      await foto(page, `03-hotseat-tras-mover-${vista}`);
    });

    test(`EXP-ISO puzle «alcance» resuelto de punta a punta en ${vista}`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/?modo=puzle&id=alcance&${RAPIDO}${sufijo(vista)}`);
      await expect(page.getByTestId("puzle")).toBeVisible(CARGA);
      await listo(page);
      await page.getByTestId("accion-mover").click();
      await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
      await foto(page, `04-puzle-mover-${vista}`);
      await clicCelda(page, [4, 6]);
      await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
      await page.getByTestId("accion-weapon.bow").click();
      await expect.poll(async () => (await celdas(page, "objetivo")).length).toBeGreaterThan(0);
      await page.mouse.move(5, 5);
      await foto(page, `05-puzle-alcance-y-objetivo-${vista}`);
      await clicCelda(page, [4, 3]);
      await expect(page.getByTestId("puzle-resultado")).toBeVisible(CARGA);
      await foto(page, `06-puzle-resuelto-${vista}`);
    });

    test(`EXP-ISO La Senda: batalla en ${vista}`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await inyectar(page, desplegarTodas(marchar(conPrimeraParada("batalla", nueva()))));
      await page.goto(`/?modo=senda&${RAPIDO}${sufijo(vista)}`);
      await page.getByTestId("senda-continuar").click();
      await expect(page.getByTestId("medidor-tramo")).toBeVisible(CARGA);
      await listo(page);
      await foto(page, `07-senda-batalla-${vista}`);
      await moverYPeligro(page);
      await foto(page, `08-senda-mover-y-peligro-${vista}`);
    });
  }
});
