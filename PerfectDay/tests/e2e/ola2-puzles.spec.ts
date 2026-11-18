// Ola 2, carril E: puzles tácticos «gana en N activaciones» (DEC-050). Todo es local (LocalConnection) y
// determinista: el primer puzle («alcance») lo resuelve la IA por defecto paso a paso («Paso de IA»), y
// terminar la activación sin actuar lo falla (lo comprueba también el test unitario TC-393).
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";

const CLAVE = "perfectday.puzles.v1";
const PUZLE = "alcance";
const RAPIDO = "anim=0&ia=0";
/** La primera carga de la partida (Phaser en diferido) puede tardar con la máquina ocupada. */
const CARGA = { timeout: 60_000 };

async function esperarMiTurno(page: Page): Promise<void> {
  await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "puzle", CARGA);
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
}

/** Resuelve el puzle «alcance» con los pasos de la IA (mover hasta tener tiro y disparar). */
async function resolver(page: Page): Promise<void> {
  await esperarMiTurno(page);
  const resultado = page.getByTestId("puzle-resultado");
  for (let i = 0; i < 4 && !(await resultado.isVisible()); i++) {
    const paso = page.getByTestId("ia-paso");
    await expect(paso).toBeEnabled({ timeout: 30_000 });
    const antes = await page
      .getByTestId("panel-acciones")
      .getAttribute("data-intenciones-enviadas");
    await paso.click();
    await expect(page.getByTestId("panel-acciones")).not.toHaveAttribute(
      "data-intenciones-enviadas",
      antes ?? "",
    );
    await Promise.race([
      resultado.waitFor({ state: "visible", timeout: 30_000 }).catch(() => undefined),
      expect(paso)
        .toBeEnabled({ timeout: 30_000 })
        .catch(() => undefined),
    ]);
  }
  await expect(resultado).toBeVisible({ timeout: 30_000 });
}

test.describe("DEC-050 puzles tácticos", () => {
  test("TC-395 puzle desde la portada: lista pendiente, resolverlo, «Resuelto en 1» y lista «resuelto»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto(`/?${RAPIDO}`);
    await page.getByTestId("puzles").click();
    await expect(page.getByTestId("puzles-lista")).toBeVisible();
    await expect(page.locator("[data-testid^='jugar-']")).toHaveCount(2);
    await expect(page.getByTestId(`puzle-${PUZLE}`)).toHaveAttribute("data-estado", "pendiente");
    await expect(page.getByTestId(`puzle-estado-${PUZLE}`)).toHaveText("Pendiente");
    await evidencia(page, "lista-de-puzles-pendientes");

    await page.getByTestId(`jugar-${PUZLE}`).click();
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-id", PUZLE);
    await expect(page.getByTestId("puzle-enunciado")).not.toBeEmpty();
    await esperarMiTurno(page);
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-restantes", "0");
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-usadas", "1");
    await evidencia(page, "puzle-en-juego-con-enunciado");

    await resolver(page);
    const resultado = page.getByTestId("puzle-resultado");
    await expect(resultado).toHaveAttribute("data-resultado", "resuelto");
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 1");
    await expect(page.getByTestId("puzle-sin-almacenamiento")).toHaveCount(0);
    await evidencia(page, "resuelto-en-1");
    const guardado = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE);
    expect(JSON.parse(guardado ?? "{}")).toEqual({ [PUZLE]: 1 });

    await page.getByTestId("puzle-volver-fin").click();
    await expect(page.getByTestId(`puzle-${PUZLE}`)).toHaveAttribute("data-estado", "resuelto");
    await expect(page.getByTestId(`puzle-estado-${PUZLE}`)).toHaveText("Resuelto en 1");
    await evidencia(page, "lista-con-el-puzle-resuelto");
    await page.getByTestId("puzles-salir").click();
    await expect(page.getByTestId("inicio")).toBeVisible();
  });

  test("TC-396 fallar el puzle («No era por ahí»), ver la solución en texto y reintentar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto(`/?modo=puzle&id=${PUZLE}&${RAPIDO}`);
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-id", PUZLE);
    await esperarMiTurno(page);
    await page.getByTestId("accion-terminar").click();
    const resultado = page.getByTestId("puzle-resultado");
    await expect(resultado).toBeVisible({ timeout: 60_000 });
    await expect(resultado).toHaveAttribute("data-resultado", "fallado");
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("No era por ahí");
    await evidencia(page, "puzle-fallado");
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE)).toBeNull();

    await page.getByTestId("puzle-ver-solucion-fin").click();
    const solucion = page.getByTestId("puzle-solucion");
    await expect(solucion.locator("li").first()).toBeVisible({ timeout: 120_000 });
    await expect(solucion).toContainText("atacar con");
    expect(Number(await page.getByTestId("puzle-soluciones").textContent())).toBeGreaterThan(0);
    await evidencia(page, "solucion-en-texto");

    await page.getByTestId("puzle-reintentar-fin").click();
    await expect(resultado).toHaveCount(0);
    await esperarMiTurno(page);
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-estado", "en-curso");
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-usadas", "1");
    await evidencia(page, "reintento-desde-la-posicion-inicial");
    await resolver(page);
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 1");
    await evidencia(page, "resuelto-tras-reintentar");
  });

  test("TC-397 id desconocido en la URL: aviso y lista de puzles; sin id, la lista", async ({
    page,
    evidencia,
  }) => {
    await page.goto(`/?modo=puzle&id=no-existe&${RAPIDO}`);
    await expect(page.getByTestId("puzles-lista")).toBeVisible();
    await expect(page.getByTestId("puzle-desconocido")).toContainText("no-existe");
    await expect(page.locator("[data-testid^='jugar-']")).toHaveCount(2);
    await expect(page.getByTestId("partida")).toHaveCount(0);
    await evidencia(page, "id-desconocido-con-aviso");
    await page.goto(`/?modo=puzle&${RAPIDO}`);
    await expect(page.getByTestId("puzles-lista")).toBeVisible();
    await expect(page.getByTestId("puzle-desconocido")).toHaveCount(0);
    await evidencia(page, "sin-id-lista");
  });

  test("TC-398 localStorage no disponible: el puzle se juega y se resuelve, con aviso de que no se guardó", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.addInitScript(() => {
      const denegar = () => {
        throw new Error("almacenamiento denegado");
      };
      Storage.prototype.getItem = denegar;
      Storage.prototype.setItem = denegar;
    });
    await page.goto(`/?modo=puzle&id=${PUZLE}&${RAPIDO}`);
    await resolver(page);
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 1");
    await expect(page.getByTestId("puzle-sin-almacenamiento")).toBeVisible();
    await evidencia(page, "resuelto-sin-almacenamiento");
    await page.getByTestId("puzle-volver-fin").click();
    await expect(page.getByTestId(`puzle-${PUZLE}`)).toHaveAttribute("data-estado", "pendiente");
    await evidencia(page, "lista-sigue-pendiente");
  });
});
