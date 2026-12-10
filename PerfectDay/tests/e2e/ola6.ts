// Ola 6 (hallazgos de combate): evidencias en tests/evidence/<fecha>/OLA6/<TC>/ y copia para revisión humana en
// okf/arte/exp-arte/o6-<TC>-NN-<paso>-<ancho>x<alto>.png (PD_CAPTURAS cambia esa carpeta; desde un worktree se apunta
// al checkout principal). Con las reglas v1, carpeta OLA6-v1 y prefijo o6v1-.
import { test as base, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA, tcDe } from "./evidence";
import { V2 } from "./ola31";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");
const PREFIJO = V2 ? "o6-" : "o6v1-";
const CARPETA = V2 ? "OLA6" : "OLA6-v1";

export const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, CARPETA, tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const v = page.viewportSize();
      const nombre = `${String(n).padStart(2, "0")}-${paso}${v ? `-${v.width}x${v.height}` : ""}.png`;
      const path = join(dir, nombre);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `${PREFIJO}${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});
export { expect } from "@playwright/test";

/** Caja de un elemento en la ventana (redondeada). */
export async function cajaDe(page: Page, selector: string) {
  return page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return {
      x: Math.round(b.left),
      y: Math.round(b.top),
      w: Math.round(b.width),
      h: Math.round(b.height),
      bottom: Math.round(b.bottom),
      right: Math.round(b.right),
      sh: (e as HTMLElement).scrollHeight,
      ch: (e as HTMLElement).clientHeight,
    };
  }, selector);
}

/** Punto de la casilla en la ventana (gancho del tablero). */
export async function puntoDe(page: Page, c: readonly [number, number]) {
  return page.evaluate(([x, y]) => {
    const t = (
      window as unknown as {
        __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
      }
    ).__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
}
