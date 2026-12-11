// EXP-CARTUCHO (DEC-086 modificada, petición de Miki 2026-12-03): los conmutadores del combate (sonido, deshacer
// movimiento, zona de peligro, «Jugada de la IA», «IA juega por mí» y la leyenda de iconos) viven en el menú
// «Ajustes» de la partida (popup `ajustes-menu`, botón `ajustes-abrir`). Estos ayudantes lo abren, actúan y lo
// cierran, para que los specs que pulsaban esos controles sigan funcionando igual.
import { expect, type Locator, type Page } from "@playwright/test";

const menu = (page: Page) => page.getByTestId("ajustes-menu");

/** Abre el menú «Ajustes» si está cerrado y lo devuelve. */
export async function abrirAjustes(page: Page): Promise<Locator> {
  if (!(await menu(page).isVisible())) {
    const boton = page.getByTestId("ajustes-abrir");
    await expect(boton).toBeVisible({ timeout: 60_000 });
    await boton.click();
  }
  await expect(menu(page)).toBeVisible();
  return menu(page);
}

/**
 * Cierra el menú «Ajustes» si está abierto. Con `dispatchEvent` para que funcione aunque otra capa (la pantalla de
 * fin) ya esté encima.
 */
export async function cerrarAjustes(page: Page): Promise<void> {
  if (await menu(page).isVisible()) {
    await menu(page).getByTestId("popup-cerrar").dispatchEvent("click");
    await expect(menu(page)).toHaveCount(0);
  }
}

/** Abre el menú, ejecuta `fn` con él y lo vuelve a cerrar (si no estaba ya abierto). */
export async function enAjustes<T>(page: Page, fn: (menu: Locator) => Promise<T>): Promise<T> {
  const yaAbierto = await menu(page).isVisible();
  const m = await abrirAjustes(page);
  try {
    return await fn(m);
  } finally {
    if (!yaAbierto) await cerrarAjustes(page);
  }
}

/** «Jugada de la IA» (`ia-paso`) desde el menú «Ajustes». */
export async function jugadaIa(page: Page): Promise<void> {
  await enAjustes(page, (m) => m.getByTestId("ia-paso").click());
}

/** Marca (o desmarca) «IA juega por mí» (`ia-por-mi`) desde el menú «Ajustes» si no lo está ya. */
export async function iaPorMi(page: Page, marcar = true): Promise<void> {
  await enAjustes(page, async (m) => {
    const box = m.getByTestId("ia-por-mi");
    if ((await box.isChecked()) !== marcar) await box.setChecked(marcar);
  });
}
