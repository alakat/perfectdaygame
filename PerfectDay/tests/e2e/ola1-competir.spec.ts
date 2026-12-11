// Ola 1, carril C «Competir y presumir»: clasificación por puntuación Elo (DEC-046) y unidades más usadas (DEC-047)
// en el lobby. TC-377 y TC-379 con el servidor FALSO del cliente; TC-378 contra el servidor REAL con el proveedor de
// identidad falso (PD_AUTH_FAKE=1, solo test, DEC-017) y dos navegadores.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Browser, Page } from "@playwright/test";
import { expect, FECHA, test } from "./evidence";
import { iaPorMi } from "./ajustes";
import { abrirEnLinea } from "./portada";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FALSO = "/?falso=1&retardo=300&ia=40&anim=0&semilla=7";
/** La base de datos de E2E persiste entre ejecuciones: alias y unidades únicos por ejecución. */
const RUN = Date.now().toString(36).slice(-5);

async function lobbyFalso(page: Page, url: string, alias = "Ana"): Promise<void> {
  await page.goto(url);
  await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
  await page.getByTestId("login-fake-nombre").fill(alias);
  await page.getByTestId("login-fake").click();
  const confirmar = page.getByTestId("alias-confirmar");
  await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
  if (await confirmar.isVisible()) await confirmar.click();
  await page.getByTestId("entrar-lobby").click();
  await expect(page.getByTestId("lobby")).toBeVisible();
}

async function loginReal(browser: Browser, alias: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/?anim=0&ia=50");
  await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
  await page.getByTestId("login-fake-nombre").fill(alias);
  await page.getByTestId("login-fake").click();
  const confirmar = page.getByTestId("alias-confirmar");
  await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
  if (await confirmar.isVisible()) {
    await page.getByTestId("alias-texto").fill(alias);
    await confirmar.click();
  }
  await expect(page.getByTestId("entrar-lobby")).toBeVisible();
  return page;
}

const hastaFase = (page: Page, f: string, timeout = 15_000) =>
  expect(page.getByTestId("sala")).toHaveAttribute("data-fase", f, { timeout });

function evidenciaJson(tc: string, fichero: string, datos: unknown): void {
  const dir = join(ROOT, "tests/evidence", FECHA, tc);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, fichero), JSON.stringify(datos, null, 2));
}

test.describe("Ola 1 (C) lobby: clasificación y unidades más usadas", () => {
  test("TC-377 [cliente, servidor falso] el lobby muestra la clasificación con la fila propia resaltada, la variación de la última partida y las unidades más usadas", async ({
    page,
    evidencia,
  }) => {
    await lobbyFalso(page, `${FALSO}&clasificado=1`);
    const panel = page.getByTestId("clasificacion");
    await expect(panel).toContainText("Clasificación");
    const filas = panel.getByTestId("clasificacion-fila");
    await expect(filas).toHaveCount(5);
    // Ordenada por puntuación: Carla (1048) primera; Ana (1016) segunda, por delante de Dani (1015).
    await expect(filas.nth(0)).toHaveAttribute("data-alias", "Carla");
    await expect(filas.nth(1)).toHaveAttribute("data-alias", "Ana");
    await expect(filas.nth(1)).toHaveAttribute("data-propia", "true");
    await expect(filas.nth(1)).toHaveClass(/propia/);
    await expect(filas.nth(1).getByTestId("clasificacion-puntuacion")).toHaveText("1016");
    await expect(panel.locator('[data-propia="true"]')).toHaveCount(1);
    // La fila propia ya está en la tabla: no se repite debajo.
    await expect(panel.getByTestId("clasificacion-propia")).toHaveCount(0);
    const variacion = panel.getByTestId("clasificacion-variacion");
    await expect(variacion).toHaveAttribute("data-variacion", "16");
    await expect(variacion).toContainText("+16");
    await expect(variacion).toContainText("Victoria");

    const populares = page.getByTestId("unidades-populares");
    await expect(populares).toContainText("Unidades más usadas");
    const entrada = populares.getByTestId("popular-entrada");
    await expect(entrada).toHaveCount(1);
    await expect(entrada).toHaveAttribute("data-autor", "Carla");
    await expect(entrada).toContainText("Guardia de Carla");
    await expect(entrada).toContainText("3 partidas");
    await expect(entrada).toContainText("2 jugadores distintos");
    // Junto al historial de publicaciones (DEC-041), que sigue visible.
    await expect(page.getByTestId("historial")).toBeVisible();
    await panel.scrollIntoViewIfNeeded();
    await evidencia(page, "lobby-clasificacion-y-unidades-mas-usadas");
    await page.getByTestId("clasificacion-recargar").click();
    await expect(filas).toHaveCount(5);
  });

  test("TC-379 [cliente, servidor falso] una cuenta sin partidas puntuadas ve su fila aparte, sin posición ni variación", async ({
    page,
    evidencia,
  }) => {
    await lobbyFalso(page, FALSO, "Nuria");
    const panel = page.getByTestId("clasificacion");
    await expect(panel.getByTestId("clasificacion-fila")).toHaveCount(4);
    await expect(
      panel.locator('[data-testid="clasificacion-fila"][data-propia="true"]'),
    ).toHaveCount(0);
    const propia = panel.getByTestId("clasificacion-propia");
    await expect(propia).toHaveAttribute("data-puntuacion", "1000");
    await expect(propia).toContainText("Nuria");
    await expect(propia).toContainText("Aún no has jugado ninguna partida puntuada");
    await expect(panel.getByTestId("clasificacion-variacion")).toHaveCount(0);
    await evidencia(page, "clasificacion-sin-partidas");
  });
});

test("TC-378 [servidor real, OAuth falso] tras una partida en línea cada jugador ve su variación en el lobby y la unidad publicada usada aparece entre las más usadas", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(300_000);
  const aliasG = `Gina${RUN}`;
  const aliasH = `Hugo${RUN}`;
  const gina = await loginReal(browser, aliasG);
  const hugo = await loginReal(browser, aliasH);

  // Hugo publica una unidad (DS-006) directamente por la API con su sesión.
  const bundle = JSON.parse(
    readFileSync(join(ROOT, "tests/data/f4/unit-bundle-valido.json"), "utf8"),
  ) as { unit: Record<string, unknown> };
  const nombre = `Ballestero ${RUN}`;
  const publicada = await hugo.request.post("/api/units", {
    data: { ...bundle, unit: { ...bundle.unit, name: nombre } },
  });
  expect(publicada.status()).toBe(201);
  const pub = (await publicada.json()) as { unitId: string };

  // Antes de jugar ninguno aparece en la clasificación.
  const antes = (await (await gina.request.get("/api/ranking/me")).json()) as { games: number };
  expect(antes.games).toBe(0);

  await gina.getByTestId("entrar-lobby").click();
  await expect(gina.getByTestId("lobby")).toBeVisible();
  await expect(gina.getByTestId("clasificacion-propia")).toContainText("Aún no has jugado");
  await gina.getByTestId("crear-privada").check();
  await gina.getByTestId("crear-partida").click();
  await hastaFase(gina, "LOBBY");
  const code = ((await gina.getByTestId("codigo-partida").textContent()) ?? "").trim();
  await hugo.reload();
  await abrirEnLinea(hugo); // DEC-094: la cuenta vive en la ventana «En línea»
  await hugo.getByTestId("entrar-lobby").click();
  await expect(hugo.getByTestId("lobby")).toBeVisible();
  await hugo.getByTestId("codigo-sala").fill(code);
  await hugo.getByTestId("unirse-codigo").click();
  await hastaFase(hugo, "INVITADO");
  await hugo.getByTestId("aceptar").click();
  await hastaFase(hugo, "EJERCITOS");
  await hugo.getByTestId("rango-nuevo").selectOption("1");
  await hugo.getByTestId(`anadir-${pub.unitId}`).click();
  await hugo.getByTestId("anadir-unit.archer").click();
  await hugo.getByTestId("enviar-ejercito").click();
  await gina.getByTestId("rango-nuevo").selectOption("1");
  await gina.getByTestId("anadir-unit.soldier").click();
  await gina.getByTestId("anadir-unit.archer").click();
  await gina.getByTestId("enviar-ejercito").click();
  await hastaFase(gina, "MAPA");
  await gina.getByTestId("mapa-map.original_10x10").click();
  await hastaFase(gina, "DESPLIEGUE");
  await gina.getByTestId("despliegue-auto").first().click();
  await hugo.getByTestId("despliegue-auto").first().click();
  await hastaFase(gina, "LISTOS");
  await gina.getByTestId("listo").click();
  await hugo.getByTestId("listo").click();
  await expect(gina.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  await expect(hugo.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  for (const p of [gina, hugo]) {
    await iaPorMi(p);
  }
  await expect(gina.getByTestId("fin-partida")).toBeVisible({ timeout: 180_000 });
  await expect(hugo.getByTestId("fin-partida")).toBeVisible({ timeout: 30_000 });
  await evidencia(gina, "fin-gina");

  // Al volver al lobby cada uno ve su variación; la suma es cero (+16 y −16 entre dos cuentas nuevas).
  const variaciones: number[] = [];
  for (const [p, alias] of [
    [gina, aliasG],
    [hugo, aliasH],
  ] as const) {
    await p.getByTestId("nueva-partida").click();
    await expect(p.getByTestId("lobby")).toBeVisible();
    const variacion = p.getByTestId("clasificacion-variacion");
    await expect(variacion).toBeVisible();
    const delta = Number(await variacion.getAttribute("data-variacion"));
    variaciones.push(delta);
    await expect(variacion).toContainText(delta > 0 ? "+16" : "−16");
    // Fila propia resaltada: en la tabla si entra en el top, o aparte debajo.
    const propia = p.locator(
      `[data-testid="clasificacion-fila"][data-propia="true"], [data-testid="clasificacion-propia"]`,
    );
    await expect(propia).toHaveCount(1);
    await expect(propia).toContainText(alias);
    await expect(propia).toContainText(delta > 0 ? "1016" : "984");
    await p.getByTestId("clasificacion").scrollIntoViewIfNeeded();
    await evidencia(p, `lobby-${alias === aliasG ? "gina" : "hugo"}-con-variacion`);
  }
  expect([...variaciones].sort((a, b) => a - b)).toEqual([-16, 16]);

  // La unidad publicada que llevó Hugo aparece en «Unidades más usadas»; las originales, no.
  const entrada = gina.locator(`[data-testid="popular-entrada"][data-unidad="${pub.unitId}"]`);
  await expect(entrada).toHaveAttribute("data-autor", aliasH);
  await expect(entrada).toHaveAttribute("data-partidas", "1");
  await expect(entrada).toHaveAttribute("data-jugadores", "1");
  await expect(entrada).toContainText(nombre);
  await expect(
    gina.locator('[data-testid="popular-entrada"][data-unidad^="unit.archer"]'),
  ).toHaveCount(0);
  await gina.getByTestId("unidades-populares").scrollIntoViewIfNeeded();
  await evidencia(gina, "unidades-mas-usadas");

  const ranking = await (await gina.request.get("/api/ranking?limit=50")).json();
  const populares = await (await gina.request.get("/api/units/popular?limit=50")).json();
  const me = await (await gina.request.get("/api/me")).json();
  evidenciaJson("TC-378", "api.json", { variaciones, ranking, populares, me });
  await gina.context().close();
  await hugo.context().close();
});
