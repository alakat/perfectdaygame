// P-08: el registro y la línea de tiempo nombran a las unidades por su nombre, sin el código de la partida («A1»,
// «B2»); el id va en `data-unidad`. Ayudas de E2E para localizar la línea de una unidad concreta.
import type { Locator, Page } from "@playwright/test";

/** Líneas del registro protagonizadas (o con objetivo) por la unidad `id` que contienen `texto`. */
export function lineaDe(page: Page, id: string | null, texto: string | RegExp): Locator {
  return page.locator('[data-testid="registro-linea"]').filter({
    has: page.locator(`[data-testid="registro-unidad"][data-unidad="${id ?? ""}"]`),
    hasText: texto,
  });
}

/** Nombre con que la línea de tiempo llama a la unidad `id` (de la frase accesible de su ficha). */
export async function nombreDe(page: Page, id: string): Promise<string> {
  const frase =
    (await page
      .locator(`[data-testid="tl-lista-entrada"][data-unidad="${id}"] .pd-ayuda-ancla`)
      .first()
      .getAttribute("aria-label")) ?? "";
  const m = /^Orden \d+: (.+?)(?: rival)?,/.exec(frase);
  if (!m?.[1]) throw new Error(`sin nombre para ${id}: «${frase}»`);
  return m[1];
}
