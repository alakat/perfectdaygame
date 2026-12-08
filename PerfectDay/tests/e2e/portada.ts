// DEC-094: la pantalla de título agrupa opciones en submenús (Escaramuza, Opciones) y ventanas (En línea, Reto
// diario). Estos ayudantes llegan a cada opción desde la portada para que los specs que pulsaban directamente un
// botón de la portada antigua sigan funcionando igual.
import { expect, type Page } from "@playwright/test";

const SUBMENU: Readonly<Record<string, string>> = {
  "iniciar-practica": "portada-escaramuza",
  "iniciar-hotseat": "portada-escaramuza",
  puzles: "portada-escaramuza",
  tutorial: "portada-opciones",
  enciclopedia: "portada-opciones",
};

/** Pulsa la opción `testId` de la portada, abriendo antes su submenú si está en uno. */
export async function elegirEnPortada(page: Page, testId: string): Promise<void> {
  const sub = SUBMENU[testId];
  const boton = page.getByTestId(testId);
  if (sub && !(await boton.isVisible())) {
    const entrada = page.getByTestId(sub);
    await expect(entrada).toBeVisible({ timeout: 60_000 });
    await entrada.click();
  }
  await expect(boton).toBeVisible({ timeout: 60_000 });
  await boton.click();
}

/** Abre la ventana «En línea» (cuenta, lobby o aviso) desde la portada. */
export async function abrirEnLinea(page: Page): Promise<void> {
  const ventana = page.getByTestId("portada-en-linea-ventana");
  if (await ventana.isVisible()) return;
  const entrada = page.getByTestId("portada-en-linea");
  await expect(entrada).toBeVisible({ timeout: 60_000 });
  await entrada.click();
  await expect(ventana).toBeVisible();
}

/** Abre la ventana del reto diario (estado, racha y «Jugar») desde la portada. */
export async function abrirReto(page: Page): Promise<void> {
  const ventana = page.getByTestId("portada-reto-ventana");
  if (await ventana.isVisible()) return;
  const entrada = page.getByTestId("portada-reto");
  await expect(entrada).toBeVisible({ timeout: 60_000 });
  await entrada.click();
  await expect(ventana).toBeVisible();
}
