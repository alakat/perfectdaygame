// Evidencias E2E (regla global): capturas en tests/evidence/<AAAA-MM-DD>/<TC>/.
import { test as base, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const FECHA = new Date().toISOString().slice(0, 10);

export function tcDe(titulo: string): string {
  const m = /^(TC-\d{3,4})/.exec(titulo);
  if (!m?.[1]) throw new Error(`El título del test debe empezar por su TC: "${titulo}"`);
  return m[1];
}

type Evidencia = (page: Page, paso: string) => Promise<void>;

export const test = base.extend<{ evidencia: Evidencia }>({
  // Playwright exige el patrón de objeto vacío en fixtures sin dependencias.
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const dir = join(ROOT, "tests/evidence", FECHA, tcDe(testInfo.title));
    mkdirSync(dir, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const path = join(dir, `${String(n).padStart(2, "0")}-${paso}.png`);
      await page.screenshot({ path, fullPage: true });
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});
export { expect } from "@playwright/test";
