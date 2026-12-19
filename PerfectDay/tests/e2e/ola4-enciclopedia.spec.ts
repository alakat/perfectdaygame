// Ola 4, A-22 (DEC-117 propuesta): las reglas de La Senda en la enciclopedia (pestaña «La Senda») y en el popup único
// de explicación (`EnciclopediaSenda`, montado en ?modo=pruebas-ui). Los textos se comparan con la configuración que
// lee el propio test: nada de cifras escritas a mano. TC-1155..TC-1157.
import { PANTALLAS, expect, quieto, test } from "./ola4";
import { RAPIDO, sendaCtx } from "./senda-fixtures";

const CARGA = { timeout: 60_000 };

test.describe("Ola 4 · A-22 Reglas de La Senda", () => {
  for (const tam of PANTALLAS)
    test(`TC-1155 enciclopedia: pestaña «La Senda» con sus reglas a ${tam.width}×${tam.height}`, async ({
      page,
      evidencia,
    }) => {
      const c = sendaCtx().config;
      await page.setViewportSize(tam);
      await page.goto(`/?modo=enciclopedia&${RAPIDO}`);
      await expect(page.getByTestId("enciclopedia-pantalla")).toBeVisible(CARGA);
      await page.getByTestId("enc-pestana-senda").click();
      await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", "senda");
      // DEC-137: ya no hay entrada de vigilia; los descansos citan su cura.
      await expect(page.getByTestId("reglas-senda-vigilia")).toHaveCount(0);
      await expect(page.getByTestId("reglas-senda-descansos")).toContainText(
        `${Math.round(c.descansos.acampar.cura * 100)} %`,
      );
      await expect(page.getByTestId("reglas-senda-reloj")).toContainText(
        `${c.reloj.tramosPorFranja * 4} tramos por día`,
      );
      await quieto(page);
      await evidencia(page, `pestana-senda-${tam.width}`);
      // El índice lleva a la entrada.
      await page.getByTestId("reglas-senda-ir-puntuacion").click();
      await expect(page.getByTestId("reglas-senda-puntuacion")).toHaveAttribute(
        "data-destacada",
        "true",
      );
      await expect(page.getByTestId("reglas-senda-puntuacion")).toBeInViewport();
      await quieto(page);
      await evidencia(page, `puntuacion-${tam.width}`);
    });

  test("TC-1156 popup único de reglas: se abre en la entrada pedida, busca y se cierra con Esc", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[0]);
    await page.goto("/?modo=pruebas-ui");
    await page.getByTestId("pruebas-reglas-senda").click();
    const popup = page.getByTestId("enciclopedia-senda");
    await expect(popup).toBeVisible();
    // DEC-137: se abre en «descansos» (antes, en «vigilia»).
    await expect(page.getByTestId("reglas-senda-descansos")).toHaveAttribute(
      "data-destacada",
      "true",
    );
    await expect(page.getByTestId("reglas-senda-descansos")).toBeInViewport();
    await quieto(page);
    await evidencia(page, "popup-descansos");
    await page.getByTestId("enciclopedia-senda-buscar").fill("relevo");
    await expect(page.getByTestId("reglas-senda-asaltos")).toBeVisible();
    await expect(page.getByTestId("reglas-senda-descansos")).toHaveCount(0);
    await quieto(page);
    await evidencia(page, "popup-busca-relevo");
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
  });

  test("TC-1157 [alternativo] búsqueda sin resultados en las reglas: aviso, y la enciclopedia pasa a otra pestaña con resultados", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[1]);
    await page.goto("/?modo=pruebas-ui");
    await page.getByTestId("pruebas-reglas-senda").click();
    await page.getByTestId("enciclopedia-senda-buscar").fill("zzzz");
    await expect(page.getByTestId("reglas-senda-sin-resultados")).toBeVisible();
    await quieto(page);
    await evidencia(page, "popup-sin-resultados-960");
    await page.goto(`/?modo=enciclopedia&${RAPIDO}`);
    await page.getByTestId("enc-pestana-senda").click();
    await page.getByTestId("enciclopedia-buscar").fill("arquero");
    // Ninguna regla habla de arqueros: se enseña la primera pestaña del catálogo con resultados.
    await expect(page.getByTestId("enc-lista")).not.toHaveAttribute("data-seccion", "senda");
    await page.getByTestId("enciclopedia-buscar").fill("cicatriz");
    await expect(page.getByTestId("enc-pestana-senda")).not.toHaveAttribute("data-resultados", "0");
  });
});
