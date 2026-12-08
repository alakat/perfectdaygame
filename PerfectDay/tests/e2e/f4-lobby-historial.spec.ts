// DEC-041 (petición de Miki al probar F4): volver al lobby desde «Editar unidad» e historial de publicaciones en
// el lobby (quién publicó qué unidad, arma, hechizo o apoyo, con una breve descripción). Servidor FALSO del cliente;
// contra el servidor real lo comprueba TC-340 (Fede ve la unidad de Elena en el historial).
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { abrirEnLinea } from "./portada";

const FALSO = "/?falso=1&retardo=300&ia=40&anim=0&semilla=7";

async function lobby(page: Page, alias = "Ana"): Promise<void> {
  await page.goto(FALSO);
  await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
  await page.getByTestId("login-fake-nombre").fill(alias);
  await page.getByTestId("login-fake").click();
  const confirmar = page.getByTestId("alias-confirmar");
  await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
  if (await confirmar.isVisible()) await confirmar.click();
  await page.getByTestId("entrar-lobby").click();
  await expect(page.getByTestId("lobby")).toBeVisible();
}

const campo = (page: Page, ruta: string) => page.getByTestId(`input-${ruta}`);

test.describe("DEC-041 lobby: volver del editor e historial de publicaciones", () => {
  test("TC-345 [cliente, servidor falso] «Editar unidad» tiene «Volver al lobby»; cancelar la confirmación no sale", async ({
    page,
    evidencia,
  }) => {
    await lobby(page);
    await page.getByTestId("lobby-editor").click();
    await expect(page.getByTestId("mis-unidades")).toBeVisible();
    await expect(page.getByTestId("salir-editor")).toHaveText("Volver al lobby");
    await page.getByTestId("crear-unidad").click();
    await expect(page.getByTestId("editor-unidad")).toBeVisible();
    const volver = page.getByTestId("salir-editor");
    await expect(volver).toHaveText("Volver al lobby");
    await evidencia(page, "editar-unidad-con-volver-al-lobby");

    // Camino alternativo: el jugador cancela la confirmación y sigue en el editor con su borrador.
    await campo(page, "unit.name").fill("Borrador sin publicar");
    page.once("dialog", (d) => void d.dismiss());
    await volver.click();
    await expect(page.getByTestId("editor-unidad")).toBeVisible();
    await expect(campo(page, "unit.name")).toHaveValue("Borrador sin publicar");

    // Happy path: confirma y vuelve al lobby.
    page.once("dialog", (d) => {
      expect(d.message()).toContain("Se perderá la unidad sin publicar");
      void d.accept();
    });
    await volver.click();
    await expect(page.getByTestId("lobby")).toBeVisible();
    await evidencia(page, "de-vuelta-en-el-lobby");
  });

  test("TC-346 [cliente, servidor falso] el historial del lobby muestra quién publicó qué, con descripción breve", async ({
    page,
    evidencia,
  }) => {
    await lobby(page);
    // La unidad de ejemplo de Carla ya está publicada en el servidor falso.
    const historial = page.getByTestId("historial");
    await expect(historial.getByTestId("historial-entrada").first()).toHaveAttribute(
      "data-autor",
      "Carla",
    );
    await evidencia(page, "historial-inicial");

    // Ana publica una unidad con un arma nueva descrita y la ve arriba del historial al volver.
    await page.getByTestId("lobby-editor").click();
    await page.getByTestId("duplicar-origen").selectOption("unit.archer");
    await page.getByTestId("duplicar-unidad").click();
    await campo(page, "unit.name").fill("Arquera de Ana");
    await page.getByTestId("nueva-arma").click();
    await campo(page, "weapons[0].name").fill("Arco corto");
    await campo(page, "weapons[0].description").fill(
      "Arco ligero para hostigar desde la segunda línea. ".repeat(4),
    );
    await campo(page, "unit.actions[0]").selectOption("draft.arma_1");
    await expect(page.getByTestId("coste-minimo")).not.toHaveAttribute("data-valor", "");
    const ajustar = page.getByTestId("ajustar-coste");
    if (await ajustar.isVisible()) await ajustar.click();
    await expect(page.getByTestId("validacion")).toHaveAttribute("data-estado", "valida");
    await page.getByTestId("publicar-unidad").click();
    await expect(page.getByTestId("aviso-editor")).toContainText("versión 1");
    await page.getByTestId("salir-editor").click();
    await expect(page.getByTestId("lobby")).toBeVisible();

    const primera = historial.getByTestId("historial-entrada").first();
    await expect(primera).toHaveAttribute("data-autor", "Ana");
    await expect(primera).toContainText("Ana publicó Arquera de Ana (v1)");
    const arma = primera.locator('[data-testid="historial-item"][data-tipo="weapon"]');
    await expect(arma).toContainText("Arma nueva: Arco corto");
    // Descripción breve (recortada con «…»); la completa queda en el title.
    await expect(arma).toContainText("Arco ligero para hostigar");
    await expect(arma).toContainText("…");
    await expect(historial.getByTestId("historial-entrada").nth(1)).toHaveAttribute(
      "data-autor",
      "Carla",
    );
    await evidencia(page, "historial-con-la-unidad-de-ana");
  });
});
