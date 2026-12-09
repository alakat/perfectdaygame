// Ola 4, P-13 (DEC-110 propuesta): en «Elige tu compañía» pulsar una compañía solo la selecciona; la senda empieza
// con «Empezar». Este ayudante hace las dos cosas, para los E2E que antes pulsaban el botón de la compañía.
import type { Page } from "@playwright/test";

/** Selecciona la compañía `id` en la lista y pulsa «Empezar». */
export async function empezarCon(page: Page, id: string): Promise<void> {
  await page.getByTestId(`senda-compania-${id}`).click();
  await page.getByTestId("senda-empezar").click();
}

/** Ola 4, P-12: el texto de «Compartir» es el de `shareText` y, en la línea siguiente, el enlace a la crónica. */
export function conEnlace(texto: string): RegExp {
  const t = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${t}\\nhttps?://[^\\s]+/cronica#v1\\.[A-Za-z0-9_-]+$`);
}
