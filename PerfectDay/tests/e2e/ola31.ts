// Ola 3.1 (P-14, P-16, P-17 de okf/plan/PENDIENTES-exp-cartucho.md): ayudantes comunes de sus E2E. Evidencias en
// tests/evidence/<fecha>/OLA31/<TC>/ y copia para revisión humana en PD_CAPTURAS (por defecto okf/arte/exp-arte del
// worktree) con el prefijo o31- (con las reglas v1, o31v1-).
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rulesetById } from "../../packages/content/src/index";
import type { Cell } from "../../packages/rules-core/src/index";
import { FECHA, tcDe } from "./evidence";

export const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");
const REGLAS = rulesetById();
export const V2 = REGLAS.piezas.d1 && REGLAS.piezas.d2;
const PREFIJO = process.env.PD_CAPTURAS_PREFIJO ?? (V2 ? "o31-" : "o31v1-");
const CARPETA = V2 ? "OLA31" : "OLA31-v1";

/** `evidencia(page, paso)`: captura numerada del TC del título, con copia para revisión. */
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

export { expect };

/** Tamaños de pantalla de la ola: el de referencia y el estrecho. */
export const PANTALLAS = [
  { width: 1280, height: 720 },
  { width: 960, height: 640 },
] as const;

interface Ganchos {
  __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
}

export async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
}

export async function senalar(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(
    ([x, y]) => (window as unknown as Ganchos).__pdTablero?.cellToClient(x, y) ?? null,
    [c[0], c[1]] as const,
  );
  if (!p) throw new Error("tablero no montado");
  await page.mouse.move(p.x, p.y);
}

export async function pulsarCasilla(page: Page, c: Cell): Promise<void> {
  await senalar(page, c);
  await page.mouse.down();
  await page.mouse.up();
}

/**
 * P-17: el elemento se ve DE VERDAD, sin desplazar nada (Playwright, al pasar el ratón, desplaza el elemento a la
 * vista; así pasaban los E2E de P-09 aunque la ventana de la unidad quedara fuera de la pantalla): su caja cae
 * entera dentro de la ventana del navegador y el punto central no lo tapa otro elemento.
 */
export async function aLaVista(l: Locator): Promise<void> {
  const r = await l.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    // `elementFromPoint` salta lo que no recibe el ratón (popups, ventanas): se fuerza a que todo lo reciba y se
    // recorre la pila de pintado hasta el elemento; solo cuenta como «encima» lo que pinta algo (fondo, imagen,
    // lienzo o borde), no las capas transparentes que ocupan todo el escenario.
    const css = document.createElement("style");
    css.textContent = "* { pointer-events: auto !important; }";
    document.head.append(css);
    const pila = document.elementsFromPoint(cx, cy);
    css.remove();
    const pinta = (e: Element) => {
      const st = getComputedStyle(e);
      return (
        ["IMG", "CANVAS", "svg", "VIDEO"].includes(e.tagName) ||
        st.backgroundImage !== "none" ||
        (st.backgroundColor !== "rgba(0, 0, 0, 0)" && st.backgroundColor !== "transparent") ||
        parseFloat(st.borderTopWidth) > 0
      );
    };
    let arriba: Element | null = null;
    for (const e of pila) {
      if (e === el || el.contains(e) || e.contains(el)) break;
      if (pinta(e)) {
        arriba = e;
        break;
      }
    }
    return {
      b: { x: b.left, y: b.top, w: b.width, h: b.height },
      vw: window.innerWidth,
      vh: window.innerHeight,
      tapado: arriba !== null && arriba !== el && !el.contains(arriba),
      quien: arriba ? `${arriba.tagName}.${String(arriba.className)}` : "",
    };
  });
  expect(r.b.w, "con tamaño").toBeGreaterThan(0);
  expect(r.b.x, "dentro por la izquierda").toBeGreaterThanOrEqual(0);
  expect(r.b.y, "dentro por arriba").toBeGreaterThanOrEqual(0);
  expect(r.b.x + r.b.w, "dentro por la derecha").toBeLessThanOrEqual(r.vw + 0.5);
  expect(r.b.y + r.b.h, "dentro por abajo").toBeLessThanOrEqual(r.vh + 0.5);
  expect(r.tapado, `no lo tapa ${r.quien}`).toBe(false);
}

/** Pasa el ratón por el centro del elemento SIN desplazar la página (a diferencia de `locator.hover`). */
export async function rozar(page: Page, l: Locator): Promise<void> {
  const b = await l.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.move(b.x, b.y);
}
