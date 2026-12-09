// La Senda v2, carril C (R1, C1-04): modo de muerte permanente (ESP-011 §5.10; HU-053; DEC-080). El selector sale
// activado según `modos.porDefecto`; el sello se ve en la cabecera, en «Continuar», en el fin, en la crónica y en el
// texto de compartir (que da `shareText`).
import { shareText } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import type { Page } from "@playwright/test";
import { inyectarCronica, cronicaCompleta, leerGuardado, RAPIDO, sendaCtx } from "./senda-fixtures";
import { conEnlace, empezarCon } from "./nueva-senda";

/** Abre La Senda con una semilla y llega a la elección de compañía. */
async function aCompanias(page: Page, semilla: number): Promise<void> {
  await inyectarCronica(page, cronicaCompleta());
  await page.goto(`/?modo=senda&semilla=${semilla}&${RAPIDO}`);
  await page.getByTestId("senda-nueva").click();
  await expect(page.getByTestId("senda-companias")).toBeVisible();
}

/** Abandona la senda en curso y comprueba el sello del fin, el texto de compartir y la crónica. */
async function abandonarYComprobar(page: Page, modo: "permanente" | "clasico"): Promise<void> {
  await page.getByTestId("senda-abandonar").click();
  await page.getByTestId("senda-abandonar-confirmar").click();
  const fin = page.getByTestId("senda-fin");
  await expect(fin).toBeVisible();
  await expect(fin.getByTestId("sello-modo")).toHaveAttribute("data-modo", modo);
  const final = await leerGuardado(page);
  const texto = shareText(sendaCtx(), final);
  await expect(page.getByTestId("senda-compartir-texto")).toHaveValue(conEnlace(texto));
  expect(texto.split("\n")[0]).toContain(
    modo === "permanente" ? "· muerte permanente ·" : "· sin muerte permanente ·",
  );
  await page.getByTestId("senda-otra").click();
  await expect(page.getByTestId("senda-cronica-mejor-0-modo")).toHaveAttribute("data-modo", modo);
}

test.describe("La Senda v2: modo de muerte permanente", () => {
  test("TC-626 por defecto se empieza con muerte permanente y el sello se ve en los cuatro sitios", async ({
    page,
    evidencia,
  }) => {
    const c = sendaCtx().config;
    expect(c.modos.porDefecto).toBe("permanente");
    await aCompanias(page, 101);
    const selector = page.getByTestId("modo-muerte-permanente");
    await expect(selector).toBeChecked();
    const mult = String(c.modos.muertePermanente.multPuntuacion).replace(".", ",");
    await expect(page.getByTestId("senda-modo-frase")).toHaveText(
      `Quien cae en combate no vuelve. La puntuación vale × ${mult}`,
    );
    // Ola 4 (P-13): el modo lo dice el botón «Empezar» de la barra.
    await expect(page.getByTestId("senda-empezar")).toContainText("con muerte permanente");
    await evidencia(page, "selector-activado");

    await empezarCon(page, "guardia");
    await expect(page.getByTestId("senda-cabecera").getByTestId("sello-modo")).toHaveAttribute(
      "data-modo",
      "permanente",
    );
    expect((await leerGuardado(page)).muertePermanente).toBe(true);
    await evidencia(page, "cabecera-con-sello");

    await page.reload();
    await expect(
      page.getByTestId("senda-guardada-resumen").getByTestId("sello-modo"),
    ).toHaveAttribute("data-modo", "permanente");
    await evidencia(page, "continuar-con-sello");
    await page.getByTestId("senda-continuar").click();
    await abandonarYComprobar(page, "permanente");
    await evidencia(page, "cronica-con-sello");
  });

  test("TC-627 con el selector desactivado se crea una senda en modo clásico", async ({
    page,
    evidencia,
  }) => {
    await aCompanias(page, 102);
    await page.getByTestId("modo-muerte-permanente").uncheck();
    await expect(page.getByTestId("senda-modo-frase")).toHaveText(
      "Las unidades caen y vuelven heridas; pueden quedar con cicatrices",
    );
    // Ola 4 (P-13): el modo lo dice el botón «Empezar» de la barra.
    await expect(page.getByTestId("senda-empezar")).toContainText("sin muerte permanente");
    await evidencia(page, "selector-desactivado");
    await empezarCon(page, "guardia");
    const sello = page.getByTestId("senda-cabecera").getByTestId("sello-modo");
    await expect(sello).toHaveAttribute("data-modo", "clasico");
    await expect(sello).toHaveText("Sin muerte permanente");
    expect((await leerGuardado(page)).muertePermanente).toBe(false);
    await evidencia(page, "cabecera-modo-clasico");
    await abandonarYComprobar(page, "clasico");
    await evidencia(page, "cronica-modo-clasico");
  });

  test("TC-628 [alternativo] con la senda empezada no hay selector de modo", async ({
    page,
    evidencia,
  }) => {
    await aCompanias(page, 103);
    await empezarCon(page, "guardia");
    await expect(page.getByTestId("senda-juego")).toBeVisible();
    await expect(page.getByTestId("modo-muerte-permanente")).toHaveCount(0);
    await evidencia(page, "juego-sin-selector");
    await page.reload();
    await expect(page.getByTestId("senda-continuar")).toBeVisible();
    await expect(page.getByTestId("modo-muerte-permanente")).toHaveCount(0);
    await evidencia(page, "inicio-sin-selector");
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("modo-muerte-permanente")).toHaveCount(0);
    expect((await leerGuardado(page)).muertePermanente).toBe(true);
    await evidencia(page, "continuada-sin-selector");
  });
});
