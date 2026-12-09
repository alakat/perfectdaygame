// Ola 4: evidencias en tests/evidence/<fecha>/OLA4/<TC>/ y copia para revisión humana en okf/arte/exp-arte/o4-<TC>-NN-*.png
// (PD_CAPTURAS cambia esa carpeta; desde un worktree se apunta al checkout principal).
import { test as base, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA, tcDe } from "./evidence";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");

export const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, "OLA4", tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const nombre = `${String(n).padStart(2, "0")}-${paso}.png`;
      const path = join(dir, nombre);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `o4-${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});
export { expect } from "@playwright/test";

/** Espera a que carguen las imágenes y aparta el ratón (sin selecciones por hover). */
export async function quieto(page: Page): Promise<void> {
  const v = page.viewportSize();
  await page.mouse.move((v?.width ?? 1280) - 4, (v?.height ?? 720) - 4);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.waitForTimeout(200);
}

/** Tamaños de pantalla de revisión (P-13): portátil 720p y la mínima soportada. */
export const PANTALLAS = [
  { width: 1280, height: 720 },
  { width: 960, height: 640 },
] as const;
