// Ajustes de Miki tras jugar La Senda v2 (DEC-084; ESP-011 §5.1, §5.2, §5.3 y §5.5). Pantalla de combate común
// (todos los modos): línea de tiempo a todo el ancho y más baja (TC-830, TC-831), botonera encima del tablero
// (TC-832), vista centrada al empezar (TC-833), tablero y mapa más grandes (TC-837), apoyos visibles (TC-842) y
// registro bajo el tablero (TC-843); cabecera de la senda compacta (TC-835, TC-836) y explicación de los apoyos en
// la ficha (TC-840).
import type { Locator, Page } from "@playwright/test";
import { explicarApoyo } from "../../apps/client/src/game/apoyos";
import { expect, test } from "./evidence";
import {
  RAPIDO,
  companiaLlena,
  conPrimeraParada,
  continuar,
  desplegarTodas,
  enVigilia,
  inyectar,
  marchar,
  nueva,
  plazoVencido,
  sendaCtx,
} from "./senda-fixtures";
import type { RunState } from "../../packages/senda/src/index";
import { iaPorMi, jugadaIa } from "./ajustes";

type Caja = { x: number; y: number; width: number; height: number };
type Golpe = {
  atacante: string;
  defensor: string;
  ofensivos: readonly string[];
  defensivos: readonly string[];
};

declare global {
  interface Window {
    __pdApoyos?: () => { apoyadas: Readonly<Record<string, number>>; golpes: readonly Golpe[] };
  }
}

const CARGA = { timeout: 60_000 };
const HOTSEAT = `/?modo=hotseat&semilla=7&${RAPIDO}`;

const tablero = (page: Page) => page.getByTestId("tablero");
const marco = (page: Page) => page.locator(".marco-tablero");

async function caja(l: Locator): Promise<Caja> {
  const b = await l.boundingBox();
  if (!b) throw new Error("sin caja");
  return b;
}

const solapan = (a: Caja, b: Caja) =>
  a.x < b.x + b.width - 0.5 &&
  b.x < a.x + a.width - 0.5 &&
  a.y < b.y + b.height - 0.5 &&
  b.y < a.y + a.height - 0.5;

async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
}

/** Ancho útil de la ventana (sin barra de desplazamiento). */
const anchoVentana = (page: Page) => page.evaluate(() => document.documentElement.clientWidth);

/** Caja en coordenadas de la ventana (lo que se ve sin desplazar). */
async function enVentana(
  l: Locator,
): Promise<{ top: number; bottom: number; left: number; right: number }> {
  return l.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
  });
}

function batallaDeSenda(): RunState {
  return desplegarTodas(marchar(conPrimeraParada("batalla", nueva())));
}

async function aLaBatalla(page: Page, run: RunState = batallaDeSenda()): Promise<void> {
  await inyectar(page, run);
  await continuar(page);
  await expect(page.getByTestId("medidor-tramo")).toBeVisible(CARGA);
  await listo(page);
}

test.describe("DEC-084 pantalla de combate común", () => {
  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a
  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.
  test.fixme("TC-830 la línea de tiempo ocupa todo el ancho de la ventana, es más baja y conserva UT relativas y el corchete de misma UT", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    const tl = await caja(page.getByTestId("pila"));
    const vw = await anchoVentana(page);
    // A todo el ancho (menos el margen de la página, 16 px por lado) y más ancha que el tablero.
    expect(tl.width).toBeGreaterThanOrEqual(vw - 2 * 16 - 2);
    expect(tl.width).toBeGreaterThan((await caja(marco(page))).width + 100);
    // Más baja: la de DEC-077 medía 124 px.
    expect(tl.height).toBeLessThanOrEqual(96);
    expect(await page.locator(".tl-cifra").allTextContents()).toEqual([
      "+0",
      "+5",
      "+10",
      "+15",
      "+20",
      "+25",
      "+30",
    ]);
    // Las cinco unidades de cada bando esperan en la misma UT: lado a lado dentro de un corchete hueco.
    const grupo = page.locator('[data-testid="tl-grupo"][data-carril="arriba"][data-rel="0"]');
    await expect(grupo).toHaveCount(1);
    const g = await caja(grupo);
    const fichas = page.locator(
      '[data-testid="pila-activa"][data-carril="arriba"], [data-testid="pila-entrada"][data-carril="arriba"][data-rel="0"]',
    );
    const cajas: Caja[] = [];
    for (const f of await fichas.all()) cajas.push(await caja(f));
    expect(cajas.length).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < cajas.length; i++) {
      const c = cajas[i] as Caja;
      expect(c.x).toBeGreaterThanOrEqual(g.x - 0.5);
      expect(c.x + c.width).toBeLessThanOrEqual(g.x + g.width + 0.5);
      for (let j = i + 1; j < cajas.length; j++) expect(solapan(c, cajas[j] as Caja)).toBe(false);
    }
    expect(await grupo.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
      "rgba(0, 0, 0, 0)",
    );
    await evidencia(page, "linea-de-tiempo-a-todo-el-ancho");
    // En La Senda, igual.
    await aLaBatalla(page);
    const tl2 = await caja(page.getByTestId("pila"));
    expect(tl2.width).toBeGreaterThanOrEqual(vw - 2 * 16 - 2);
    expect(tl2.height).toBeLessThanOrEqual(96);
    await evidencia(page, "linea-de-tiempo-en-la-senda");
  });

  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a

  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.

  test.fixme("TC-831 [alternativo] a 1000 y a 700 px la línea de tiempo sigue a todo el ancho, sin desplazamiento horizontal ni solapes", async ({
    page,
    evidencia,
  }) => {
    for (const ancho of [1000, 700]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(HOTSEAT);
      await listo(page);
      const vw = await anchoVentana(page);
      const tl = await caja(page.getByTestId("pila"));
      expect(tl.width).toBeGreaterThanOrEqual(vw - 2 * 16 - 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        vw,
      );
      const m = await caja(marco(page));
      const bot = await caja(page.getByTestId("combate-botonera"));
      const izq = await caja(page.locator(".combate-izq"));
      expect(solapan(tl, m)).toBe(false);
      expect(solapan(bot, m)).toBe(false);
      // Los paneles pasan debajo del tablero.
      expect(izq.y).toBeGreaterThanOrEqual(m.y + m.height - 1);
      await evidencia(page, `${ancho}-linea-de-tiempo`);
    }
  });

  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a

  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.

  test.fixme("TC-832 la botonera (acciones y coste en UT) está encima del tablero en práctica, hot-seat, tutorial, puzle y La Senda", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const modos = [
      `/?modo=practica&semilla=7&${RAPIDO}`,
      HOTSEAT,
      `/?modo=tutorial&leccion=1&${RAPIDO}`,
      `/?modo=puzle&id=alcance&${RAPIDO}`,
      "senda",
    ];
    for (const [i, url] of modos.entries()) {
      if (url === "senda") await aLaBatalla(page);
      else {
        await page.goto(url);
        await listo(page);
      }
      const bot = await caja(page.getByTestId("combate-botonera"));
      const m = await caja(marco(page));
      expect(bot.y + bot.height).toBeLessThanOrEqual(m.y + 1);
      // Misma columna: la botonera queda sobre el tablero.
      expect(bot.x).toBeLessThan(m.x + m.width);
      expect(bot.x + bot.width).toBeGreaterThan(m.x);
      await expect(page.getByTestId("panel-acciones")).toBeVisible();
      await expect(page.getByTestId("barra-ut")).toBeVisible();
      await evidencia(page, `modo-${i + 1}`);
    }
  });

  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a

  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.

  test.fixme("TC-833 al empezar un combate la vista se centra: línea de tiempo, botonera y tablero visibles y el tablero centrado", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const destino of ["senda", "hotseat"] as const) {
      if (destino === "senda") await aLaBatalla(page);
      else {
        await page.goto(HOTSEAT);
        await listo(page);
      }
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      const alto = await page.evaluate(() => window.innerHeight);
      const vw = await anchoVentana(page);
      const m = await enVentana(marco(page));
      const tl = await enVentana(page.getByTestId("pila"));
      const bot = await enVentana(page.getByTestId("combate-botonera"));
      for (const r of [m, tl, bot]) {
        expect(r.top).toBeGreaterThanOrEqual(-1);
        expect(r.bottom).toBeLessThanOrEqual(alto + 1);
      }
      expect(Math.abs((m.left + m.right) / 2 - vw / 2)).toBeLessThan(8);
      await page.screenshot({ path: test.info().outputPath(`${destino}.png`) });
      await evidencia(page, `centrado-${destino}`);
    }
  });

  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a

  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.

  test.fixme("TC-837 el tablero ocupa el hueco disponible (más grande) y el mapa de la senda ocupa todo el ancho", async ({
    page,
    browser,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await aLaBatalla(page);
    const canvas = await caja(tablero(page).locator("canvas"));
    const vw = await anchoVentana(page);
    const alto = await page.evaluate(() => window.innerHeight);
    const tl = await caja(page.getByTestId("pila"));
    const bot = await caja(page.getByTestId("combate-botonera"));
    // El tablero llena lo que dejan la línea de tiempo y la botonera (o el ancho de su columna).
    const hueco = alto - tl.height - bot.height - 90;
    const columna = await caja(page.locator(".combate-centro"));
    expect(
      canvas.height >= hueco - 2 || canvas.width >= columna.width - 30,
      `lienzo ${canvas.width}×${canvas.height}, hueco ${hueco}, columna ${columna.width}`,
    ).toBe(true);
    // Antes (DEC-077) el lienzo de La Senda medía unos 700 × 500 px a 1 440 × 900.
    expect(canvas.width).toBeGreaterThan(760);
    await evidencia(page, "tablero-grande");
    // El mapa de la senda (otra página: la senda guardada de esta está en batalla).
    const otra = await (
      await browser.newContext({ baseURL: test.info().project.use.baseURL })
    ).newPage();
    await otra.setViewportSize({ width: 1440, height: 900 });
    await inyectar(otra, nueva());
    await continuar(otra);
    const svg = await caja(otra.getByTestId("senda-mapa-svg"));
    const mapa = await caja(otra.getByTestId("senda-mapa"));
    expect(svg.width).toBeGreaterThanOrEqual(mapa.width - 60);
    expect(svg.width).toBeGreaterThan(vw * 0.8);
    await evidencia(otra, "mapa-a-todo-el-ancho");
    await otra.context().close();
  });

  test("TC-842 una unidad con apoyo lo muestra en el tablero y en su panel; en un golpe, las que apoyan laten con halo y línea", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    // Al empezar, las unidades de cada bando están juntas: hay unidades con insignia de apoyo.
    await expect
      .poll(
        async () =>
          Object.keys((await page.evaluate(() => window.__pdApoyos?.()))?.apoyadas ?? {}).length,
      )
      .toBeGreaterThan(0);
    // Se espera (sin mover) hasta que actúe una unidad apoyada.
    const estado = async () => {
      const a = (await page.evaluate(() => window.__pdApoyos?.()))?.apoyadas ?? {};
      const id = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
      return { apoyadas: a, activa: id };
    };
    let { apoyadas, activa } = await estado();
    for (let i = 0; i < 12 && !apoyadas[activa]; i++) {
      await page.getByTestId("accion-esperar").click();
      await listo(page);
      ({ apoyadas, activa } = await estado());
    }
    // La activa está apoyada: su panel dice «Con apoyo» y de quién.
    expect(apoyadas[activa] ?? 0).toBeGreaterThan(0);
    const apoyado = page.getByTestId("pu-apoyado");
    await expect(apoyado).toBeVisible();
    await expect(apoyado).toContainText("Con apoyo");
    await expect(apoyado).toHaveAttribute("data-cantidad", String(apoyadas[activa]));
    await evidencia(page, "insignias-de-apoyo-y-panel");
    // Se juega con «Jugada de la IA» hasta un golpe en el que alguien apoya.
    const conApoyo = async () =>
      ((await page.evaluate(() => window.__pdApoyos?.()))?.golpes ?? []).find(
        (g) => g.ofensivos.length + g.defensivos.length > 0,
      );
    for (let i = 0; i < 400 && !(await conApoyo()); i++) {
      if ((await page.getByTestId("fin-partida").count()) > 0) break;
      const n = Number(
        await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"),
      );
      await jugadaIa(page);
      await expect
        .poll(async () =>
          Number(
            await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"),
          ),
        )
        .toBeGreaterThan(n);
      await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    }
    const golpe = await conApoyo();
    expect(golpe, "ningún golpe con apoyo en la partida").toBeDefined();
    if (!golpe) return;
    // Quien apoya es del bando del apoyado (ofensivo: del atacante; defensivo: del defensor).
    for (const p of golpe.ofensivos) expect(p.slice(0, 1)).toBe(golpe.atacante.slice(0, 1));
    for (const p of golpe.defensivos) expect(p.slice(0, 1)).toBe(golpe.defensor.slice(0, 1));
    // El efecto (halo y línea) se pinta sobre el tablero: se repite el del golpe para capturarlo.
    const antes = await tablero(page).locator("canvas").screenshot();
    await page.evaluate((g) => window.__pdTablero?.apoyo?.(g), golpe);
    await page.waitForTimeout(250);
    const durante = await tablero(page).locator("canvas").screenshot();
    expect(Buffer.compare(antes, durante)).not.toBe(0);
    await evidencia(page, "efecto-de-apoyo-en-el-golpe");
  });

  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a

  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.

  test.fixme("TC-843 el registro de combate va bajo el tablero, a todo el ancho, con iconos, categorías y nombres en el color de su bando", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    const reg = await caja(page.getByTestId("panel-registro"));
    const m = await caja(marco(page));
    const vw = await anchoVentana(page);
    expect(reg.y).toBeGreaterThanOrEqual(m.y + m.height - 1);
    expect(reg.width).toBeGreaterThanOrEqual(vw - 2 * 16 - 2);
    // «IA juega por mí» hasta que haya un golpe en el registro; después se para.
    const golpes = page.locator('[data-testid="registro-linea"][data-categoria="golpe"]');
    await iaPorMi(page);
    await expect.poll(() => golpes.count(), { timeout: 180_000 }).toBeGreaterThan(0);
    await iaPorMi(page, false);
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    expect(await golpes.count()).toBeGreaterThan(0);
    // Cada línea lleva icono y categoría; las de una unidad, su bando.
    const lineas = page.getByTestId("registro-linea");
    for (const l of (await lineas.all()).slice(-12)) {
      expect(await l.getAttribute("data-icono")).toMatch(/^ui\./);
      expect(await l.getAttribute("data-categoria")).toMatch(/\w+/);
      await expect(l.locator(".registro-icono svg")).toHaveCount(1);
    }
    const golpe = golpes.last();
    const nombres = golpe.getByTestId("registro-unidad");
    expect(await nombres.count()).toBe(2);
    const colores = await nombres.evaluateAll((els) =>
      els.map((e) => ({ bando: e.getAttribute("data-bando"), color: getComputedStyle(e).color })),
    );
    const COLOR = { compania: "rgb(91, 155, 240)", rival: "rgb(238, 122, 110)" } as const;
    for (const c of colores) expect(c.color).toBe(COLOR[c.bando as keyof typeof COLOR]);
    expect(new Set(colores.map((c) => c.bando)).size).toBe(2);
    // Contraste de los nombres sobre el fondo del panel (4,5:1 como mínimo).
    const contraste = await golpe.evaluate((li) => {
      const lum = (rgb: string) => {
        const [r, g, b] = (rgb.match(/\d+/g) ?? []).slice(0, 3).map((x) => {
          const v = Number(x) / 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
      };
      const panel = li.closest(".panel") as HTMLElement;
      const fondo = lum(getComputedStyle(panel).backgroundColor);
      return [...li.querySelectorAll<HTMLElement>("[data-testid='registro-unidad']")].map((e) => {
        const c = lum(getComputedStyle(e).color);
        return (Math.max(c, fondo) + 0.05) / (Math.min(c, fondo) + 0.05);
      });
    });
    for (const c of contraste) expect(c).toBeGreaterThanOrEqual(4.5);
    await golpe.scrollIntoViewIfNeeded();
    await evidencia(page, "registro-bajo-el-tablero");
  });
});

test.describe("DEC-084 cabecera de la senda compacta y explicación de los apoyos", () => {
  test("TC-835 la cabecera de la senda es una línea fina con iconos; el texto completo va en tooltips", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const run = nueva();
    await inyectar(page, run);
    await continuar(page);
    const cab = page.getByTestId("senda-cabecera");
    await expect(cab).toBeVisible();
    // Una línea: antes medía unos 200 px de alto.
    expect((await caja(cab)).height).toBeLessThanOrEqual(56);
    await expect(page.getByTestId("senda-plazo")).toHaveAttribute(
      "data-resumen", // P-07: el resumen deja el title nativo por el popup de explicación
      /^Plazo: quedan \d+ tramos?$/,
    );
    await expect(page.getByTestId("senda-despierto")).toHaveAttribute(
      "data-resumen",
      /^Sin acampar: \d+ de \d+/,
    );
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-resumen",
      `Provisiones: ${run.provisiones}`,
    );
    await expect(page.getByTestId("senda-plazas")).toHaveAttribute(
      "data-resumen",
      /^Plazas de despliegue: /,
    );
    for (const u of run.compania) {
      const chip = page.getByTestId(`senda-unidad-${u.key}`);
      await expect(chip).toBeVisible();
      await expect(chip).toHaveAttribute(
        "data-resumen",
        new RegExp(`^${u.nombre} · .* · PV \\d+/\\d+`),
      );
    }
    // La ficha se abre desde la cabecera.
    const primera = run.compania[0];
    if (!primera) throw new Error("sin compañía");
    await page.getByTestId(`senda-ficha-abrir-${primera.key}`).click();
    await expect(page.getByTestId("senda-ficha")).toBeVisible();
    await evidencia(page, "ficha-desde-la-cabecera");
    await page.keyboard.press("Escape");
    // P-07: al pasar sale el popup con la explicación del plazo (antes, el tooltip nativo).
    await page.getByTestId("senda-plazo").hover();
    await expect(page.getByTestId("senda-explicacion")).toHaveAttribute("data-recurso", "plazo");
    await evidencia(page, "cabecera-compacta");
  });

  test("TC-836 [alternativo] con el plazo vencido, la vigilia, seis unidades y reliquias la cabecera sigue compacta y avisa", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const ctx = sendaCtx();
    const reliquias = ctx.config.reliquias.lista
      .filter((r) => r.clase === "reliquia" && !r.soloModo)
      .slice(0, 3)
      .map((r) => r.id);
    const base = companiaLlena(enVigilia(plazoVencido()));
    const run: RunState = { ...base, reliquias };
    await inyectar(page, run);
    await continuar(page);
    const cab = page.getByTestId("senda-cabecera");
    // Como mucho tres líneas finas (antes, unos 250 px), sin desbordar.
    expect((await caja(cab)).height).toBeLessThanOrEqual(128);
    expect(await cab.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const plazo = page.getByTestId("senda-plazo");
    await expect(plazo).toHaveAttribute("data-vencido", "true");
    await expect(plazo).toHaveAttribute(
      "data-resumen", // P-07: el resumen deja el title nativo por el popup de explicación
      /^Plazo vencido: los rivales traen \d+ refuerzos?$/,
    );
    await expect(plazo).toHaveClass(/senda-aviso/);
    await expect(page.getByTestId("senda-vigilia")).toBeVisible();
    for (const id of reliquias) {
      const r = page.getByTestId(`senda-reliquia-${id}`);
      await expect(r).toBeVisible();
      await expect(r).toHaveAttribute("title", /.+: .+/);
    }
    expect(await page.getByTestId("senda-compania-resumen").locator("li").count()).toBe(
      run.compania.length,
    );
    await evidencia(page, "cabecera-con-avisos");
  });

  test("TC-840 la ficha y el panel de unidad explican qué da el apoyo, a quién y cuándo, y no lo confunden con el daño del rival tipo", async ({
    page,
    browser,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const ctx = sendaCtx();
    const run = nueva();
    const conApoyo = run.compania.find((u) => ctx.catalog.units[u.unitId]?.supportId);
    if (!conApoyo) throw new Error("ninguna unidad de la compañía lleva apoyo");
    const sup = ctx.catalog.supports[ctx.catalog.units[conApoyo.unitId]?.supportId ?? ""];
    if (!sup) throw new Error("apoyo inexistente");
    const texto = explicarApoyo(sup).texto;
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId(`senda-ficha-abrir-${conApoyo.key}`).click();
    const ficha = page.getByTestId("senda-ficha");
    await expect(ficha).toBeVisible();
    const efecto = ficha.getByTestId("senda-ficha-apoyo-efecto");
    await expect(efecto).toHaveText(texto);
    await expect(efecto).toContainText("aliados");
    await expect(efecto).not.toContainText("rango");
    await expect(ficha.getByTestId("senda-ficha-ser-acertada")).toContainText(
      "Aguante ante un rival tipo",
    ); // P-05
    await ficha.getByTestId("senda-ficha-apoyo").scrollIntoViewIfNeeded();
    await evidencia(page, "ficha-con-el-apoyo-explicado");
    await page.keyboard.press("Escape");
    // En combate (otra página: la senda guardada de esta está en el mapa), el panel de la unidad activa con apoyo
    // dice lo mismo en el tooltip de su apoyo.
    const otra = await (
      await browser.newContext({ baseURL: test.info().project.use.baseURL })
    ).newPage();
    await otra.setViewportSize({ width: 1440, height: 900 });
    await aLaBatalla(otra);
    const pu = otra.getByTestId("pu-apoyo-efecto");
    for (let i = 0; i < 8 && (await pu.count()) === 0; i++) {
      await otra.getByTestId("accion-esperar").click();
      await listo(otra);
    }
    await expect(pu).toHaveCount(1);
    await pu.hover();
    await expect(otra.getByTestId("ayuda")).toContainText("Apoyo ");
    await evidencia(otra, "panel-de-unidad-con-el-apoyo");
    await otra.context().close();
  });
});
