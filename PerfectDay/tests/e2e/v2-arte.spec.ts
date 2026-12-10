// La Senda v2, carril A (ESP-012 §7.1; BRIEF-V2-A): paleta y fuentes empaquetadas (DEC-075), tooltips,
// popup y leyenda sobre la página de pruebas `?modo=pruebas-ui` (ESP-012 §4.5, punto 4).
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { AYUDA, GRUPOS_LEYENDA, ICONO_GENERICO, IDS_AYUDA } from "../../apps/client/src/game/ayuda";
import { expect, FECHA, test } from "./evidence";

const PRUEBAS = "/?modo=pruebas-ui";
const DESCONOCIDO = "ui.recurso.fiebre";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Paleta de ESP-011 §3.1 (BRIEF-V2-A, A1-01). */
const PALETA: Readonly<Record<string, string>> = {
  "--pd-fondo": "#12141c",
  "--pd-panel": "#1c2030",
  "--pd-panel-alto": "#262b3d",
  "--pd-borde": "#3b4260",
  "--pd-texto": "#efe9d9",
  "--pd-texto-2": "#b4b09f",
  "--pd-acento": "#e8c547",
  "--pd-aliado": "#5b9bf0",
  "--pd-rival": "#ee7a6e",
  "--pd-mover": "#3fb0ff",
  "--pd-atacar": "#ff9a3d",
  "--pd-objetivo": "#ff4d4d",
  "--pd-peligro": "#e04aa8",
  "--pd-mejora": "#6fd486",
  "--pd-empeora": "#ee7a6e",
  "--pd-alba": "#f2a65a",
  "--pd-dia": "#f6d55c",
  "--pd-ocaso": "#e9825a",
  "--pd-noche": "#8794e8",
  "--pd-reliquia": "#e8c547",
  "--pd-pacto": "#b78cf2",
  "--pd-maldicion": "#ee7a6e",
};

const FUENTES = [
  '400 16px "Pixelify Sans"',
  '600 16px "Pixelify Sans"',
  '400 16px "Atkinson Hyperlegible"',
  '700 16px "Atkinson Hyperlegible"',
];

/** Id de ayuda del elemento con el foco (o de su ancla). */
const enfocado = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    return a?.getAttribute("data-ayuda-id") ?? a?.getAttribute("data-testid") ?? a?.tagName ?? "";
  });

const ancla = (page: Page, id: string) => page.locator(`[data-ayuda-id="${id}"]`);

test.describe("La Senda v2, carril A: lenguaje visual y componentes base", () => {
  test("TC-610 la portada define la paleta --pd-* y carga las fuentes empaquetadas sin pedir nada a otro dominio", async ({
    page,
    evidencia,
  }) => {
    const externas: string[] = [];
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (u.protocol === "data:" || u.protocol === "blob:") return;
      if (u.hostname !== "localhost" && u.hostname !== "127.0.0.1") externas.push(r.url());
    });
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toBeVisible();
    await evidencia(page, "portada");

    const vars = await page.evaluate((nombres) => {
      const cs = getComputedStyle(document.documentElement);
      const v = (n: string) => cs.getPropertyValue(n).trim();
      return {
        colores: Object.fromEntries(nombres.map((n) => [n, v(n).toLowerCase()])),
        titulo: v("--pd-fuente-titulo"),
        texto: v("--pd-fuente-texto"),
        logo: v("--pd-fuente-logo"),
        foco: v("--pd-foco"),
      };
    }, Object.keys(PALETA));
    expect(vars.colores).toEqual(PALETA);
    // DEC-101: fuente estándar (Atkinson Hyperlegible) en toda la interfaz, títulos incluidos; la pixelada
    // (Pixelify Sans) queda solo para el logotipo en texto, pero sigue empaquetada.
    expect(vars.titulo).toContain("Atkinson Hyperlegible");
    expect(vars.texto).toContain("Atkinson Hyperlegible");
    expect(vars.logo).toContain("Pixelify Sans");
    expect(vars.foco).toMatch(/3px solid (#e8c547|rgb\(232, 197, 71\))/);

    const fuentes = await page.evaluate(async (pedidas) => {
      const out: { fuente: string; caras: number; lista: boolean }[] = [];
      for (const f of pedidas) {
        const caras = await document.fonts.load(f);
        out.push({ fuente: f, caras: caras.length, lista: document.fonts.check(f) });
      }
      const ficheros = performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((n) => n.endsWith(".woff2"));
      return { out, ficheros };
    }, FUENTES);
    for (const f of fuentes.out) {
      expect(f.caras, f.fuente).toBeGreaterThan(0);
      expect(f.lista, f.fuente).toBe(true);
    }
    expect(fuentes.ficheros.map((n) => new URL(n).pathname).sort()).toEqual([
      "/fonts/AtkinsonHyperlegible-Bold.woff2",
      "/fonts/AtkinsonHyperlegible-Regular.woff2",
      "/fonts/PixelifySans-Regular.woff2",
      "/fonts/PixelifySans-SemiBold.woff2",
    ]);

    // La página de pruebas usa la fuente estándar también en sus títulos (DEC-101).
    await page.goto(PRUEBAS);
    await expect(page.getByTestId("pruebas-ui")).toBeVisible();
    const familias = await page.evaluate(() => ({
      texto: getComputedStyle(document.querySelector('[data-testid="pruebas-ui"]') as Element)
        .fontFamily,
      titulo: getComputedStyle(document.querySelector(".pd-pruebas h2") as Element).fontFamily,
    }));
    expect(familias.texto).toContain("Atkinson Hyperlegible");
    expect(familias.titulo).toContain("Atkinson Hyperlegible");
    await page.evaluate(() => document.fonts.ready);
    await evidencia(page, "pruebas-ui-con-fuentes");
    expect(externas).toEqual([]);
    await evidencia(page, "fin");
  });

  test("TC-615 el tooltip de un atributo se abre con el ratón y con el foco, enseña la ayuda de la tabla única y se cierra con Escape", async ({
    page,
    evidencia,
  }) => {
    const fue = AYUDA["ui.attr.fue"];
    if (!fue) throw new Error("sin ayuda de Fuerza");
    await page.goto(PRUEBAS);
    await expect(page.getByTestId("pruebas-ui")).toBeVisible();
    // EXP-ARTE (DEC-089): el icono es la PNG aprobada (img) o, sin ella, el SVG procedural.
    await expect(page.getByTestId("icono-ui.recurso.prov").locator("img, svg")).toHaveAttribute(
      "aria-label",
      "Provisiones",
    );
    await expect(page.getByTestId("ayuda")).toHaveCount(0);
    await evidencia(page, "inicio");

    // Ratón.
    await ancla(page, "ui.attr.fue").hover();
    const tip = page.getByTestId("ayuda");
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(fue.nombre);
    await expect(tip).toContainText(fue.texto);
    await expect(tip.getByTestId("ayuda-desglose")).toBeVisible();
    await evidencia(page, "tooltip-raton");
    await page.mouse.move(5, 5);
    await expect(tip).toHaveCount(0);

    // Teclado: el primer Tab va al botón de la leyenda y el segundo al atributo.
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    expect(await enfocado(page)).toBe("ui.attr.fue");
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(fue.texto);
    await expect(ancla(page, "ui.attr.fue")).toHaveAttribute("aria-describedby", /.+/);
    await evidencia(page, "tooltip-foco");
    await page.keyboard.press("Escape");
    await expect(tip).toHaveCount(0);
    expect(await enfocado(page)).toBe("ui.attr.fue");
    // Escape cierra también el abierto con el ratón.
    await ancla(page, "ui.attr.fue").hover();
    await expect(tip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip).toHaveCount(0);
    await evidencia(page, "fin");
  });

  test("TC-616 [alternativo] un id sin icono propio enseña el genérico de su grupo con su id como nombre; el popup atrapa el foco y lo devuelve al cerrar", async ({
    page,
    evidencia,
  }) => {
    await page.goto(PRUEBAS);
    await expect(page.getByTestId("pruebas-ui")).toBeVisible();
    const icono = page.getByTestId(`icono-${DESCONOCIDO}`);
    await expect(icono).toHaveAttribute("data-generico", "true");
    await expect(icono.locator("svg")).toHaveAttribute("data-arte", ICONO_GENERICO.recurso);
    await ancla(page, DESCONOCIDO).hover();
    const tip = page.getByTestId("ayuda");
    await expect(tip).toBeVisible();
    await expect(tip.locator(".pd-ayuda-titulo")).toHaveText(DESCONOCIDO);
    await expect(tip.locator(".pd-ayuda-texto")).toHaveCount(0);
    await evidencia(page, "id-desconocido");
    await page.mouse.move(5, 5);

    // Popup: abrir con el teclado, recorrer con Tab sin salir y cerrar con Escape.
    const abrir = page.getByTestId("pruebas-popup-abrir");
    await abrir.focus();
    await page.keyboard.press("Enter");
    const popup = page.getByTestId("popup");
    await expect(popup).toBeVisible();
    await expect(popup).toHaveAttribute("role", "dialog");
    expect(await enfocado(page)).toBe("popup-cerrar");
    await evidencia(page, "popup-abierto");
    const recorrido: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      recorrido.push(await enfocado(page));
    }
    expect(recorrido).toEqual([
      "pruebas-popup-a",
      "pruebas-popup-b",
      "popup-cerrar",
      "pruebas-popup-a",
    ]);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    expect(await enfocado(page)).toBe("pruebas-popup-b");
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
    expect(await enfocado(page)).toBe("pruebas-popup-abrir");
    await evidencia(page, "popup-cerrado-escape");

    // Con el aspa también devuelve el foco.
    await abrir.click();
    await expect(popup).toBeVisible();
    await page.getByTestId("popup-cerrar").click();
    await expect(popup).toHaveCount(0);
    expect(await enfocado(page)).toBe("pruebas-popup-abrir");
    await evidencia(page, "fin");
  });

  test("TC-617 la leyenda se abre con H y con su botón, reúne los cinco grupos y los sprites por bando con el texto de los tooltips, y se cierra con Escape", async ({
    page,
    evidencia,
  }) => {
    await page.goto(PRUEBAS);
    await expect(page.getByTestId("pruebas-ui")).toBeVisible();
    const leyenda = page.getByTestId("leyenda");
    await expect(leyenda).toHaveCount(0);

    // H no abre la leyenda mientras se escribe en un campo de texto.
    await page.getByTestId("pruebas-texto").fill("");
    await page.getByTestId("pruebas-texto").press("h");
    await page.getByTestId("pruebas-texto").press("H");
    await expect(page.getByTestId("pruebas-texto")).toHaveValue("hH");
    await expect(leyenda).toHaveCount(0);
    await evidencia(page, "inicio");

    // Tecla H.
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("h");
    await expect(leyenda).toBeVisible();
    for (const { grupo, titulo } of GRUPOS_LEYENDA) {
      const sec = leyenda.locator(`[data-grupo="${grupo}"]`);
      await expect(sec.locator("h3")).toHaveText(titulo);
      const ids = IDS_AYUDA.filter((id) => AYUDA[id]?.grupo === grupo);
      await expect(sec.locator("li")).toHaveCount(ids.length);
      for (const id of ids) {
        const e = AYUDA[id];
        const fila = leyenda.getByTestId(`leyenda-${id}`);
        await expect(fila.locator("strong")).toHaveText(e?.nombre ?? "");
        await expect(fila.locator(".pd-leyenda-texto")).toHaveText(e?.texto ?? "");
        // EXP-ARTE (DEC-089): PNG aprobada (img) o SVG de respaldo, con el mismo data-arte.
        await expect(fila.locator(`[data-arte="${id}"]`)).toHaveCount(1);
      }
    }
    const sprites = leyenda.locator('[data-grupo="sprites"] li');
    await expect(sprites).toHaveCount(7);
    await expect(sprites.first().locator('[data-bando="compania"]')).toHaveCount(1);
    await expect(sprites.first().locator('[data-bando="rival"]')).toHaveCount(1);
    await expect(leyenda.locator('[data-grupo="accion"]')).toHaveCount(0);
    await evidencia(page, "leyenda-con-h");
    // Captura de la leyenda como evidencia visual del inventario de iconos (TC-612).
    const dir612 = join(ROOT, "tests/evidence", FECHA, "TC-612");
    mkdirSync(dir612, { recursive: true });
    await page.screenshot({ path: join(dir612, "01-leyenda.png"), fullPage: true });
    await leyenda.locator(".pd-popup-cuerpo").evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await page.screenshot({ path: join(dir612, "02-leyenda-sprites.png"), fullPage: true });
    await page.keyboard.press("Escape");
    await expect(leyenda).toHaveCount(0);

    // El texto de la leyenda es el del tooltip.
    await ancla(page, "ui.attr.fue").hover();
    const tooltip = await page.getByTestId("ayuda").locator(".pd-ayuda-texto").textContent();
    await page.mouse.move(5, 5);

    // Botón.
    const boton = page.getByTestId("leyenda-abrir");
    await boton.click();
    await expect(leyenda).toBeVisible();
    await expect(
      leyenda.getByTestId("leyenda-ui.attr.fue").locator(".pd-leyenda-texto"),
    ).toHaveText(tooltip ?? "");
    await evidencia(page, "leyenda-con-boton");
    await page.keyboard.press("Escape");
    await expect(leyenda).toHaveCount(0);
    expect(await enfocado(page)).toBe("leyenda-abrir");
    await evidencia(page, "fin");
  });
});
