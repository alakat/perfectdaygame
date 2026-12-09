// Ola 3.1, P-16: fuente estándar (Atkinson Hyperlegible) en toda la interfaz, con cifras tabulares, tamaño mínimo
// legible y sin maquetas rotas; la pixelada solo en el logotipo en texto. Se mide en la pantalla de título, el mapa de
// La Senda y el combate, a 1280×720 y 960×640.
import type { Page } from "@playwright/test";
import { escenario } from "./combate-fixtures";
import { CARGA, expect, listo, PANTALLAS, test } from "./ola31";
import { inyectar, inyectarBatalla, nueva } from "./senda-fixtures";

interface Medida {
  readonly sinAtkinson: string[];
  readonly pequenos: string[];
  readonly desbordados: string[];
  readonly anchoPagina: number;
  readonly anchoVentana: number;
}

/**
 * Recorre los elementos visibles con texto propio: fuente (debe ser Atkinson salvo el logotipo), tamaño (≥ 12 px;
 * 11 px solo la cifra decorativa del atajo) y botones o cabeceras cuyo texto desborda su caja.
 */
async function medir(page: Page): Promise<Medida> {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none";
    };
    const conTexto = (el: Element) =>
      [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "");
    const sinAtkinson: string[] = [];
    const pequenos: string[] = [];
    for (const el of document.querySelectorAll("body *")) {
      if (!conTexto(el) || !visible(el)) continue;
      if (el.closest(".pd-sr, .tl-texto, [aria-hidden='true'] .pd-sr")) continue;
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
      const desc = `${el.tagName}.${String(el.className).slice(0, 40)} «${(el.textContent ?? "").trim().slice(0, 20)}»`;
      if (!el.closest(".logotipo, .portada-logo-titulo") && !/Atkinson/.test(st.fontFamily))
        sinAtkinson.push(`${desc} ${st.fontFamily}`);
      const tam = parseFloat(st.fontSize);
      if (tam < 11.5 && !el.closest(".accion-tecla")) pequenos.push(`${desc} ${tam}px`);
    }
    const desbordados: string[] = [];
    for (const el of document.querySelectorAll("button, h1, h2, h3, .accion-nombre")) {
      // Ocultos a la vista (solo para el lector de pantalla, 1 px): no cuentan.
      if (!visible(el) || el.clientWidth <= 2) continue;
      const st = getComputedStyle(el);
      if (st.overflow === "visible" && st.whiteSpace !== "nowrap") continue;
      if (el.scrollWidth > el.clientWidth + 2)
        desbordados.push(
          `${el.tagName}.${String(el.className).slice(0, 40)} «${(el.textContent ?? "").trim().slice(0, 24)}» ${el.scrollWidth}>${el.clientWidth}`,
        );
    }
    return {
      sinAtkinson,
      pequenos,
      desbordados,
      anchoPagina: document.documentElement.scrollWidth,
      anchoVentana: innerWidth,
    };
  });
}

function comprobar(m: Medida): void {
  expect(m.sinAtkinson, "todo el texto en Atkinson Hyperlegible").toEqual([]);
  expect(m.pequenos, "nada por debajo de 12 px").toEqual([]);
  expect(m.desbordados, "ningún botón o título desborda").toEqual([]);
  expect(m.anchoPagina, "sin desplazamiento horizontal").toBeLessThanOrEqual(m.anchoVentana);
}

for (const v of PANTALLAS) {
  test.describe(`${v.width}×${v.height}`, () => {
    test.use({ viewport: v });

    test(`TC-1022 fuente estándar en el título, el mapa de La Senda y el combate; el logotipo, en pixelada (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(150_000);
      // Pantalla de título.
      await page.goto("/");
      await expect(page.getByTestId("portada-escaramuza")).toBeVisible(CARGA);
      await page.evaluate(() => document.fonts.ready);
      comprobar(await medir(page));
      const logo = page.locator(".logotipo, .portada-logo-titulo").first();
      if ((await logo.count()) > 0)
        expect(await logo.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Pixelify/);
      await evidencia(page, "titulo");
      // Mapa de La Senda.
      await inyectar(page, nueva());
      await page.goto("/?modo=senda&anim=0&ia=0");
      await page.getByTestId("senda-continuar").click();
      await expect(page.getByTestId("senda-mapa")).toBeVisible(CARGA);
      comprobar(await medir(page));
      await evidencia(page, "senda-mapa");
    });

    test(`TC-1023 combate con la fuente estándar: cifras tabulares, nada por debajo de 12 px y el menú, la ventana y la iniciativa sin desbordar (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(150_000);
      const e = escenario();
      await inyectarBatalla(page, e.listo());
      await page.goto("/?modo=senda&anim=0&ia=40");
      await page.getByTestId("senda-continuar").click();
      await listo(page);
      await page.mouse.move(2, 2);
      comprobar(await medir(page));
      // Cifras tabulares: «111» y «000» miden lo mismo con la fuente de la interfaz.
      const anchos = await page.evaluate(() => {
        const s = document.createElement("span");
        s.style.cssText = "position:absolute;visibility:hidden;font-size:20px";
        document.querySelector(".cc-menu")?.append(s);
        s.textContent = "111";
        const a = s.getBoundingClientRect().width;
        s.textContent = "000";
        const b = s.getBoundingClientRect().width;
        const fv = getComputedStyle(s).fontVariantNumeric;
        s.remove();
        return { a, b, fv };
      });
      expect(anchos.fv).toContain("tabular-nums");
      expect(Math.abs(anchos.a - anchos.b)).toBeLessThan(0.5);
      await evidencia(page, "combate");
      // Práctica (modo clásico) también.
      await page.goto("/?modo=practica&semilla=7&anim=0&ia=40");
      await listo(page);
      await page.mouse.move(2, 2);
      comprobar(await medir(page));
      await evidencia(page, "practica");
    });
  });
}
