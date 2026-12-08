// EXPERIMENTO EXP-CARTUCHO, carril C (rama perfectday/exp-cartucho-c; DEC-086, DEC-087): capturas de las pantallas
// de portada y menú, elegir compañía y modo, victoria con Experiencia y botín, ascenso, reliquias y fin de la senda
// con la dirección «Cartucho isométrico». Comprueba de paso las piezas nuevas (escena isométrica, sprites en lugar
// de retratos, conmutador del modo, cinturón y filtros de reliquias, héroe MVP y logros). Evidencias en
// tests/evidence/<fecha>/EXP-CARTUCHO/c-*.png.
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA } from "./evidence";
import {
  batallaTerminada,
  companiaLlena,
  conMuerta,
  continuar,
  cronicaConVistas,
  enAscenso,
  inyectar,
  inyectarBatalla,
  jefeFinalGanado,
  marchar,
  nueva,
  RAPIDO,
  sendaCtx,
} from "./senda-fixtures";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = join(ROOT, "tests/evidence", FECHA, "EXP-CARTUCHO");
const CARGA = { timeout: 60_000 };

async function foto(page: Page, nombre: string, completa = false): Promise<void> {
  mkdirSync(DIR, { recursive: true });
  await page.mouse.move(2, 2);
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(DIR, `c-${nombre}.png`), fullPage: completa });
}

async function aTras(page: Page): Promise<void> {
  await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
  await page.getByTestId("nueva-partida").click();
  await expect(page.getByTestId("senda-tras")).toBeVisible();
}

test.describe("EXP-CARTUCHO carril C (experimento)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
  });

  test("EXP-CARTUCHO-C portada y menú, con y sin senda guardada", async ({ page }) => {
    // DEC-094: pantalla de título «mesa de guerra»; práctica, hot-seat y puzles en Escaramuza; tutorial y
    // enciclopedia en Opciones; el reto, en su ventana. Los casos propios son TC-910..TC-916.
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toBeVisible();
    for (const id of ["senda", "portada-reto", "portada-escaramuza", "portada-opciones"])
      await expect(page.getByTestId(id)).toBeVisible();
    await page.getByTestId("portada-escaramuza").click();
    for (const id of ["iniciar-practica", "iniciar-hotseat", "puzles"])
      await expect(page.getByTestId(id)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByTestId("portada-opciones").click();
    for (const id of ["tutorial", "enciclopedia"]) await expect(page.getByTestId(id)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByTestId("portada-reto").click();
    await expect(page.getByTestId("reto-diario")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("portada-escena")).toHaveAttribute(
      "data-escena",
      "escena-titulo-mesa",
    );
    await expect(page.getByTestId("portada-continuar-senda")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await foto(page, "01-portada");

    await inyectar(page, marchar(nueva()));
    await page.goto("/");
    await expect(page.getByTestId("portada-sello-modo")).toHaveAttribute("data-modo", "permanente");
    await page.getByTestId("senda").hover();
    await foto(page, "01-portada-continuar");
    await page.getByTestId("portada-continuar-senda").click();
    await expect(page.getByTestId("senda-juego")).toBeVisible();
  });

  test("EXP-CARTUCHO-C elegir compañía y modo", async ({ page }) => {
    await page.goto(`/?modo=senda&${RAPIDO}&semilla=438271`);
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId("senda-companias")).toBeVisible();
    await expect(page.getByTestId("modo-muerte-permanente")).toBeChecked();
    await expect(page.locator(".cc-compania-escena [data-arte]").first()).toBeVisible();
    await page.getByTestId("senda-compania-ficha-guardia").hover();
    await foto(page, "02-compania");
    await foto(page, "02-compania-completa", true);
    await page.getByTestId("modo-muerte-permanente").uncheck({ force: true });
    await expect(page.getByTestId("senda-compania-guardia")).toContainText(
      "empezar sin muerte permanente",
    );
    await foto(page, "02-compania-sin-muerte");
  });

  test("EXP-CARTUCHO-C victoria con un caído, Experiencia y botín", async ({ page }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada && r.caidas.length > 0);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    await expect(page.locator('[data-testid^="muerta-"] .c-lapida').first()).toBeVisible();
    await foto(page, "07-victoria");
    await page.getByTestId("senda-botin-ficha-0").hover();
    await expect(page.getByTestId("senda-botin-que-pasaria")).toBeVisible();
    await page.getByTestId("senda-botin-0").click();
    await page.getByTestId("senda-botin-ficha-0").hover();
    await page.screenshot({ path: join(DIR, "c-07-victoria-botin-elegido.png"), fullPage: true });
  });

  test("EXP-CARTUCHO-C victoria con la compañía completa (muchas unidades)", async ({ page }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada, companiaLlena);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    await foto(page, "07-victoria-muchas");
  });

  test("EXP-CARTUCHO-C ascenso con el sprite grande detrás", async ({ page }) => {
    await inyectar(page, enAscenso());
    await continuar(page);
    await expect(page.getByTestId("senda-ascenso")).toBeVisible();
    await expect(page.locator(".ca-sprite-grande [data-arte]")).toBeVisible();
    await expect(page.getByTestId("senda-ascenso").locator(".pd-retrato")).toHaveCount(0);
    const opcion = page.getByTestId("senda-ascenso-eleccion").locator("button[data-valor]").first();
    await opcion.click();
    await opcion.hover();
    await page.screenshot({ path: join(DIR, "c-08-ascenso.png") });
  });

  test("EXP-CARTUCHO-C reliquias, pactos y maldiciones", async ({ page }) => {
    const lista = sendaCtx().config.reliquias.lista.filter(
      (r) => !r.soloModo || r.soloModo === "permanente",
    );
    const llevadas = [
      ...lista.filter((r) => r.clase === "reliquia").slice(0, 2),
      ...lista.filter((r) => r.clase === "maldicion").slice(0, 1),
    ].map((r) => r.id);
    const vistas = [
      ...lista.filter((r) => r.clase === "reliquia").slice(2, 4),
      ...lista.filter((r) => r.clase === "pacto").slice(0, 2),
    ].map((r) => r.id);
    await inyectar(
      page,
      { ...nueva(), reliquias: llevadas },
      { cronica: cronicaConVistas(vistas) },
    );
    await continuar(page);
    await page.getByTestId("senda-abrir-inventario").click();
    await expect(page.getByTestId("senda-inventario")).toBeVisible();
    await expect(page.getByTestId("senda-cinturon")).toBeVisible();
    const primera = llevadas[0] ?? "";
    await page.getByTestId(`senda-cinturon-${primera}`).hover();
    await page.screenshot({ path: join(DIR, "c-11-reliquias.png") });
    await page.getByRole("tab", { name: "Sin descubrir" }).click();
    // Con «Sin descubrir», la llevada solo está en el cinturón, no en el álbum.
    await expect(page.getByTestId(`senda-inventario-${primera}`)).toHaveCount(0);
    await expect(page.getByTestId(`senda-cinturon-${primera}`)).toBeVisible();
    await foto(page, "11-reliquias-sin-descubrir");
  });

  test("EXP-CARTUCHO-C fin de la senda: victoria con héroe MVP y logros", async ({ page }) => {
    test.setTimeout(240_000);
    const b = jefeFinalGanado(false);
    await inyectarBatalla(page, b);
    await continuar(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
    await page.getByTestId("nueva-partida").click();
    await page.getByTestId("senda-tras-continuar").click();
    await expect(page.getByTestId("senda-fin")).toBeVisible(CARGA);
    await expect(page.getByTestId("senda-fin-mvp")).toBeVisible();
    await expect(page.getByTestId("senda-puntos-total")).toBeVisible();
    await foto(page, "12-fin-victoria");
    await page.getByTestId("senda-fin-abrir-cronica").click();
    await expect(page.getByTestId("senda-puntuacion")).toBeVisible();
    await foto(page, "12-fin-cronica", true);
  });

  test("EXP-CARTUCHO-C fin de la senda: abandono con un caído", async ({ page }) => {
    await inyectar(page, conMuerta(marchar(nueva())));
    await continuar(page);
    await page.getByTestId("senda-abandonar").click();
    await page.getByTestId("senda-abandonar-confirmar").click();
    await expect(page.getByTestId("senda-fin")).toBeVisible();
    await expect(page.getByTestId("senda-fin-muerta-u1")).toContainText("Aquí yace");
    await foto(page, "12-fin-caido");
  });
});
