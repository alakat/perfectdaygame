// Ola 3.1, flecos del combate: el pronóstico no promete más daño del que le queda al objetivo («Quita 20 PV (de
// 54)») y la ficha de La Senda no dice «acierto 100 %» con las reglas v2 (no hay tirada). A 1280×720.
import { escenario } from "./combate-fixtures";
import { expect, listo, PANTALLAS, pulsarCasilla, senalar, test, V2 } from "./ola31";
import { inyectarBatalla } from "./senda-fixtures";

test.use({ viewport: PANTALLAS[0] });

test("TC-1032 sobre un objetivo con poca vida el pronóstico dice «Quita N PV (de M)» con N = su vida, y la ficha no enseña «acierto 100 %»", async ({
  page,
  evidencia,
}) => {
  test.setTimeout(120_000);
  const e = escenario();
  const as = e.id("unit.assassin");
  e.mover(as, [3, 3]).mover("B1", [4, 3]).dejarEnPv("B1", 20);
  e.activarEn(as, 1).activarEn("B1", 40).activarEn("B2", 41);
  await inyectarBatalla(page, e.listo());
  await page.goto("/?modo=senda&anim=0&ia=40");
  await page.getByTestId("senda-continuar").click();
  await listo(page);
  await page.getByTestId("accion-weapon.poisoned_knife").click();
  await senalar(page, [4, 3]);
  const dano = page.getByTestId("pronostico-dano");
  await expect(dano).toBeVisible();
  if (V2) await expect(dano).toHaveText(/^Quita 20 PV \(de \d+\)$/);
  else await expect(dano).toContainText("20 PV");
  await expect(page.getByTestId("cc-bocadillo-cifra")).toContainText("20");
  await expect(page.getByTestId("pronostico-muerte")).toHaveText(/Lo derriba|Puede derribarlo/);
  await evidencia(page, "pronostico-recortado");
  // Ficha de la compañía desde la batalla: con v2 ningún arma dice «acierto 100 %».
  await page.getByTestId("accion-weapon.poisoned_knife").click();
  await pulsarCasilla(page, [3, 3]);
  await page.locator(".cc-unidad").getByTestId("accion-ficha-completa").click();
  const ficha = page.getByTestId("senda-ficha");
  await expect(ficha).toBeVisible();
  if (V2) {
    await expect(ficha.getByTestId("senda-ficha-acciones")).not.toContainText("acierto 100 %");
    await expect(ficha.getByTestId("senda-ficha-rival-tipo")).not.toContainText("acierto");
    await expect(ficha.getByTestId("senda-ficha-aguante-texto")).not.toContainText("100 %");
  }
  await evidencia(page, "ficha-sin-acierto");
});
