// EXP-CARTUCHO, carril B (DEC-086, DEC-088): ayudas de los E2E para el mercado en pestañas y el mapa sin fila de
// compañía. Fichero propio para no tocar senda-fixtures.ts (lo comparten otros carriles).
import type { Page } from "@playwright/test";

/** Abre la pestaña del puesto del mercado que vende el artículo `id` (los puestos van en pestañas). */
export async function verArticulo(page: Page, id: string): Promise<void> {
  const panel = page.locator('[role="tabpanel"]').filter({
    has: page.getByTestId(`senda-articulo-${id}`),
  });
  const nombre = (await panel.getAttribute("aria-label")) ?? "";
  const pestana = page.getByRole("tab", { name: new RegExp(`^${nombre}`) });
  if ((await pestana.getAttribute("aria-selected")) !== "true") await pestana.click();
}

/** En el mapa, abre la lista de la compañía (la fila de tarjetas ya no está siempre a la vista). */
export async function abrirCompania(page: Page): Promise<void> {
  const boton = page.getByTestId("senda-compania-abrir");
  if ((await boton.getAttribute("aria-expanded")) !== "true") await boton.click();
}
