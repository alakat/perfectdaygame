// La Senda v2, carril U (DEC-077): pantalla de partida común rediseñada en todos los modos. Disposición
// en tres columnas con el tablero centrado y enmarcado, línea de tiempo horizontal, capas de alcance con
// color, trama y borde, unidades con sprite, panel de unidad, barra de acciones, pronóstico y registro.
import type { Locator, Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AYUDA, ICONO_ATRIBUTO } from "../../apps/client/src/game/ayuda";
import { CAPAS } from "../../apps/client/src/ui/combate/capas";
import { expect, FECHA, test } from "./evidence";
import { iaPorMi, jugadaIa } from "./ajustes";
import { abrirEnLinea } from "./portada";
import { nombreDe } from "./registro"; // P-08

type Cell = readonly [number, number];

declare global {
  interface Window {
    __pdTablero?: {
      cellToClient(x: number, y: number): { x: number; y: number };
      resaltar?(h: {
        move: readonly Cell[];
        reach: readonly Cell[];
        target: readonly Cell[];
      }): void;
    };
    __pdFiguras?: () => Record<string, string>;
    __pdPreparando?: () => readonly string[];
    __pdAvisos?: (avisos: Readonly<Record<string, string>> | null) => void;
  }
}

type Caja = { x: number; y: number; width: number; height: number };

const RAPIDO = "anim=0&ia=0";
const HOTSEAT = `/?modo=hotseat&semilla=7&${RAPIDO}`;
const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const tablero = (page: Page) => page.getByTestId("tablero");
const linea = (page: Page) => page.getByTestId("pila");
const marco = (page: Page) => page.locator(".marco-tablero");

async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
}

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

async function puntoDe(page: Page, c: Cell): Promise<{ x: number; y: number }> {
  return page.evaluate(([x, y]) => {
    const t = window.__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
}

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await puntoDe(page, c);
  await page.mouse.click(p.x, p.y);
}

async function celdas(page: Page, attr: "mover" | "objetivo" | "alcance"): Promise<Cell[]> {
  return JSON.parse(
    (await tablero(page).getAttribute(`data-resaltados-${attr}`)) ?? "[]",
  ) as Cell[];
}

/** Centro horizontal del lienzo del tablero frente al centro de la ventana (sin barra de scroll). */
async function descentrado(page: Page): Promise<number> {
  const c = await caja(tablero(page).locator("canvas"));
  const vw = await page.evaluate(() => document.documentElement.clientWidth);
  return Math.abs(c.x + c.width / 2 - vw / 2);
}

async function enviadas(page: Page): Promise<number> {
  return Number(await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"));
}

/** «Jugada de la IA» de una en una hasta que se cumpla `hecho` (o termine la partida). */
async function jugarHasta(page: Page, hecho: () => Promise<boolean>, max = 400): Promise<void> {
  for (let i = 0; i < max && !(await hecho()); i++) {
    if ((await page.getByTestId("fin-partida").count()) > 0) break;
    const n = await enviadas(page);
    await jugadaIa(page);
    await expect.poll(() => enviadas(page)).toBe(n + 1);
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
  }
}

/** Estadística de luminancia (escala de grises) del centro de cada casilla, sobre UNA captura. */
async function grises(
  page: Page,
  cells: readonly Cell[],
): Promise<{ media: number; desv: number; r: number; g: number; b: number }[]> {
  return page.evaluate((cs) => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="tablero"] canvas');
    const t = window.__pdTablero;
    if (!canvas || !t) throw new Error("sin tablero");
    const off = document.createElement("canvas");
    off.width = canvas.width;
    off.height = canvas.height;
    const ctx = off.getContext("2d");
    if (!ctx) throw new Error("sin 2d");
    ctx.drawImage(canvas, 0, 0);
    const rect = canvas.getBoundingClientRect();
    const k = canvas.width / rect.width;
    // Una casilla cenital mide 56 px de lienzo: se mide su 60 % central.
    const lado = Math.round(56 * 0.6);
    return cs.map(([x, y]) => {
      const p = t.cellToClient(x, y);
      const cx = Math.round((p.x - rect.left) * k);
      const cy = Math.round((p.y - rect.top) * k);
      const img = ctx.getImageData(cx - lado / 2, cy - lado / 2, lado, lado).data;
      const ls: number[] = [];
      const rgb = [0, 0, 0];
      for (let i = 0; i < img.length; i += 4) {
        const [r = 0, g = 0, b = 0] = [img[i], img[i + 1], img[i + 2]];
        rgb[0] = (rgb[0] ?? 0) + r;
        rgb[1] = (rgb[1] ?? 0) + g;
        rgb[2] = (rgb[2] ?? 0) + b;
        ls.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
      }
      const media = ls.reduce((a, b) => a + b, 0) / ls.length;
      const desv = Math.sqrt(ls.reduce((a, b) => a + (b - media) ** 2, 0) / ls.length);
      const [r = 0, g = 0, b = 0] = rgb.map((v) => v / ls.length);
      return { media, desv, r, g, b };
    });
  }, cells);
}

/** Guarda el tablero en escala de grises como evidencia (la misma captura que se mide). */
async function evidenciaGrises(page: Page, tc: string, nombre: string): Promise<void> {
  const url = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="tablero"] canvas');
    if (!canvas) throw new Error("sin tablero");
    const off = document.createElement("canvas");
    off.width = canvas.width;
    off.height = canvas.height;
    const ctx = off.getContext("2d");
    if (!ctx) throw new Error("sin 2d");
    ctx.filter = "grayscale(1)";
    ctx.drawImage(canvas, 0, 0);
    return off.toDataURL("image/png");
  });
  const file = join(ROOT, "tests/evidence", FECHA, tc, nombre);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(url.split(",")[1] ?? "", "base64"));
}

test.describe("DEC-077 disposición y marco del tablero (U1-01)", () => {
  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a
  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.
  test.fixme("TC-657 a 1440 px el tablero está centrado en la ventana y enmarcado con el filete del acento y las esquinas doradas", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    expect(await descentrado(page)).toBeLessThan(8);
    await expect(marco(page)).toBeVisible();
    await expect(marco(page)).toHaveAttribute("data-filete", "acento");
    // Sin `frameColor`, el filete es el acento (#e8c547).
    expect(await marco(page).evaluate((el) => getComputedStyle(el).boxShadow)).toContain(
      "rgb(232, 197, 71)",
    );
    await expect(page.locator(".marco-esquina")).toHaveCount(4);
    for (const e of await page.locator(".marco-esquina").all()) await expect(e).toBeVisible();
    // Tres columnas: panel de unidad a la izquierda, tablero en el centro, paneles a la derecha.
    const izq = await caja(page.locator(".combate-izq"));
    const centro = await caja(page.locator(".combate-centro"));
    const der = await caja(page.locator(".combate-der"));
    expect(izq.x + izq.width).toBeLessThanOrEqual(centro.x + 1);
    expect(centro.x + centro.width).toBeLessThanOrEqual(der.x + 1);
    await evidencia(page, "1440-centrado-y-marco");
    await page.setViewportSize({ width: 1200, height: 900 });
    await expect.poll(() => descentrado(page)).toBeLessThan(8);
    await evidencia(page, "1200-centrado");
  });

  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a

  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.

  test.fixme("TC-658 [alternativo] a 1200 y a 1000 px los paneles pasan debajo del tablero y nada se solapa", async ({
    page,
    evidencia,
  }) => {
    for (const ancho of [1200, 1000]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(HOTSEAT);
      await listo(page);
      const centro = await caja(page.locator(".combate-centro"));
      const izq = await caja(page.locator(".combate-izq"));
      const der = await caja(page.locator(".combate-der"));
      expect(izq.y).toBeGreaterThanOrEqual(centro.y + centro.height - 1);
      expect(der.y).toBeGreaterThanOrEqual(centro.y + centro.height - 1);
      expect(solapan(izq, der)).toBe(false);
      expect(solapan(izq, centro)).toBe(false);
      expect(solapan(der, centro)).toBe(false);
      // Línea de tiempo, tablero y barra de acciones tampoco se pisan.
      const tl = await caja(linea(page));
      const m = await caja(marco(page));
      const acciones = await caja(page.getByTestId("panel-acciones"));
      expect(solapan(tl, m)).toBe(false);
      expect(solapan(m, acciones)).toBe(false);
      expect(await descentrado(page)).toBeLessThan(8);
      const vw = await page.evaluate(() => document.documentElement.clientWidth);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        vw,
      );
      await evidencia(page, `${ancho}-paneles-debajo`);
    }
  });
});

test.describe("DEC-077 línea de tiempo horizontal (U1-02, U1-03)", () => {
  // EXP-CARTUCHO (DEC-086): disposición de DEC-084/DEC-077 sustituida en la rama experimental (tablero a
  // pantalla completa, iniciativa vertical, menú contextual); se reescribirá si Miki aprueba la dirección.
  test.fixme("TC-660 la línea de tiempo está encima del tablero, a todo el ancho, rotula +0 a +30 y resalta la unidad al pasar por su ficha", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    const tl = await caja(linea(page));
    const m = await caja(marco(page));
    expect(tl.y + tl.height).toBeLessThanOrEqual(m.y);
    // DEC-084: a todo el ancho de la ventana (antes, con el ancho del tablero) y por encima de él.
    const vw = await page.evaluate(() => document.documentElement.clientWidth);
    expect(tl.width).toBeGreaterThanOrEqual(vw - 2 * 16 - 2);
    expect(tl.x).toBeLessThanOrEqual(m.x);
    expect(tl.x + tl.width).toBeGreaterThanOrEqual(m.x + m.width);
    const cifras = await page.locator(".tl-cifra").allTextContents();
    expect(cifras).toEqual(["+0", "+5", "+10", "+15", "+20", "+25", "+30"]);
    // Quien actúa ahora es el número 1, en +0 y en el carril de arriba (bando A en hot-seat).
    const activa = page.getByTestId("pila-activa");
    const unidad = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
    await expect(activa).toHaveAttribute("data-orden", "1");
    await expect(activa).toHaveAttribute("data-rel", "0");
    await expect(activa).toHaveAttribute("data-unidad", unidad);
    await expect(activa).toHaveAttribute("data-carril", "arriba");
    await evidencia(page, "encima-del-tablero");
    // Pasar por una ficha resalta su unidad en el tablero y abre su tooltip («dentro de N UT»).
    const ficha = page.locator('[data-testid="pila-entrada"][data-carril="abajo"]').first();
    const otra = (await ficha.getAttribute("data-unidad")) ?? "";
    await ficha.hover();
    await expect(tablero(page)).toHaveAttribute("data-hover", otra);
    await expect(page.getByTestId("ayuda")).toContainText("dentro de 0 UT (+0)");
    await evidencia(page, "hover-resalta-y-tooltip");
    // Tras esperar, el orden sigue siendo el de la pila: 1 es la nueva activa.
    await page.getByTestId("accion-esperar").click();
    await listo(page);
    await expect(page.getByTestId("pila-activa")).toHaveAttribute("data-orden", "1");
    const ordenes = await page
      .locator('[data-testid="pila-activa"], [data-testid="pila-entrada"]')
      .evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-orden"))));
    expect(ordenes).toEqual(ordenes.map((_, i) => i + 1));
    await evidencia(page, "tras-esperar");
  });

  test("TC-661 tres o más unidades en la misma UT se ven lado a lado dentro de un corchete; lo que cae más allá de +30 va a «más tarde»", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // Hot-seat, semilla 7: las cinco unidades de cada bando esperan en la misma UT.
    await page.goto(HOTSEAT);
    await listo(page);
    // P-14 (DEC-102): en la cola de turnos, las que actúan en la misma UT van en filas seguidas (sin pisarse, en
    // orden de actuación de arriba abajo), con la misma «UT» y una marca «a la vez ×N» en la primera.
    const arriba = page.locator(
      '[data-testid="pila-activa"][data-carril="arriba"], [data-testid="pila-entrada"][data-carril="arriba"][data-rel="0"]',
    );
    expect(await arriba.count()).toBeGreaterThanOrEqual(3);
    const cajas: Caja[] = [];
    for (const f of await arriba.all()) {
      await f.scrollIntoViewIfNeeded();
      await expect(f).toBeVisible();
      cajas.push(await caja(f));
    }
    for (let i = 0; i < cajas.length; i++)
      for (let j = i + 1; j < cajas.length; j++)
        expect(solapan(cajas[i] as Caja, cajas[j] as Caja)).toBe(false);
    const ordenes = await arriba.evaluateAll((els) =>
      els.map((e) => Number(e.getAttribute("data-orden"))),
    );
    expect(ordenes).toEqual([...ordenes].sort((a, b) => a - b));
    const grupo = page.locator('[data-testid="tl-grupo"][data-carril="arriba"][data-rel="0"]');
    await expect(grupo).toHaveCount(1);
    expect(Number(await grupo.getAttribute("data-fichas"))).toBeGreaterThanOrEqual(2);
    await expect(grupo).toContainText(/a la vez ×\d+/);
    await evidencia(page, "grupo-de-misma-ut");

    // «Más tarde»: la tercera unidad del bando A (Lancero) mueve y señala «¡A por ellos!»: si falla,
    // su próxima activación cae más allá de +30 y el fantasma va a «más tarde» con su UT relativa.
    for (let i = 0; i < 6; i++) {
      const mover = page.locator('.accion[data-accion="mover"]');
      if ((await mover.getAttribute("data-disponible")) === "true") break;
      await page.getByTestId("accion-esperar").click();
      await listo(page);
    }
    await page.getByTestId("accion-mover").click();
    await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
    await clicCelda(page, (await celdas(page, "mover"))[0] as Cell);
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await page.getByTestId("accion-cargar").hover();
    const tarde = page.getByTestId("tl-mas-tarde");
    const fantasma = tarde.getByTestId("pila-fantasma");
    await expect(fantasma).toBeVisible();
    expect(Number(await fantasma.getAttribute("data-rel"))).toBeGreaterThan(30);
    await expect(fantasma).toHaveAttribute("data-fuera-de-vista", "true");
    // P-14: la sombra dice «en N UT» y lo dice en claro: «Tu acción te pondrá aquí».
    await expect(fantasma).toContainText(`en ${await fantasma.getAttribute("data-rel")} UT`);
    await expect(fantasma).toContainText("Tu acción te pondrá aquí");
    await evidencia(page, "fantasma-en-mas-tarde");
  });

  test("TC-663 un ataque preparado es una banda rayada del inicio al impacto, con el objetivo superpuesto y un tooltip con inicio, impacto, objetivo y qué lo anula", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    await evidencia(page, "inicio");
    const preparado = page.locator('[data-testid="pila-entrada"][data-tipo="ataque-preparado"]');
    await jugarHasta(page, async () => (await preparado.count()) > 0);
    await expect(preparado.first()).toBeVisible();
    const atacante = (await preparado.first().getAttribute("data-unidad")) ?? "";
    const objetivo = (await preparado.first().getAttribute("data-objetivo")) ?? "";
    const impacto = Number(await preparado.first().getAttribute("data-ut"));
    // Se distingue sin leer texto: banda rayada, icono de impacto y retrato del objetivo encima.
    const banda = page.locator(`[data-testid="tl-banda"][data-unidad="${atacante}"]`).first();
    await expect(banda).toBeVisible();
    await expect(banda).toHaveAttribute("data-impacto", String(impacto));
    await expect(banda).toHaveAttribute("data-objetivo", objetivo);
    expect(Number(await banda.getAttribute("data-inicio"))).toBeLessThan(impacto);
    expect(await banda.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(
      "repeating-linear-gradient",
    );
    await expect(banda.locator('.tl-banda-impacto [data-icono="ui.tiempo.impacto"]')).toHaveCount(
      1,
    );
    await expect(preparado.first().locator(".tl-objetivo .pd-retrato")).toHaveCount(1);
    await evidencia(page, "banda-de-ataque-preparado");
    const nombreObjetivo = await nombreDe(page, objetivo);
    await preparado.first().hover();
    const tip = page.getByTestId("ayuda");
    await expect(tip).toContainText("Empezó a prepararse en la UT");
    await expect(tip).toContainText(`impacta en la UT ${impacto}`);
    await expect(tip).toContainText(`sobre`);
    await expect(tip).toContainText(nombreObjetivo); // P-08: por su nombre, sin el código
    await expect(tip).toContainText("Se anula si el objetivo sale del alcance");
    await evidencia(page, "tooltip-del-ataque-preparado");
  });

  test("TC-664 al señalar una acción aparece el fantasma con borde discontinuo donde quedaría la unidad activa y, con un arma con preparación, su banda fantasma", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    const fantasma = page.getByTestId("pila-fantasma");
    await expect(fantasma).toHaveCount(0);
    await page.getByTestId("accion-esperar").hover();
    await expect(fantasma).toHaveCount(1);
    await expect(fantasma).toBeVisible();
    const activa = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
    await expect(fantasma).toHaveAttribute("data-unidad", activa);
    await expect(fantasma).toHaveAttribute("data-rel", "5");
    expect(await fantasma.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("dashed");
    await expect(page.getByTestId("tl-banda-fantasma")).toHaveCount(0);
    await evidencia(page, "fantasma-de-esperar");
    await page.mouse.move(2, 2);
    await expect(fantasma).toHaveCount(0);
    // Un Goliath con el hacha (preparación) y un enemigo al alcance: banda fantasma hasta el impacto.
    const hacha = page.locator('.accion[data-accion="weapon.axe"][data-disponible="true"]');
    await jugarHasta(page, async () => (await hacha.count()) > 0);
    await page.getByTestId("accion-weapon.axe").hover();
    const bf = page.getByTestId("tl-banda-fantasma");
    await expect(bf).toBeVisible();
    await expect(fantasma).toHaveCount(1);
    const inicio = Number(await bf.getAttribute("data-inicio"));
    const impacto = Number(await bf.getAttribute("data-impacto"));
    expect(impacto - inicio).toBe(8);
    expect(await bf.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe("dashed");
    await evidencia(page, "banda-fantasma-del-hacha");
  });
});

test.describe("DEC-077 capas de alcance del tablero (U1-04)", () => {
  test("TC-665 en una misma captura en escala de grises, movimiento y alcance se distinguen por luminancia y trama; la leyenda enseña cada capa", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    // Opacidad del relleno del alcance (regla cerrada 5) y leyenda siempre visible.
    expect(CAPAS.alcance.alpha).toBeGreaterThanOrEqual(0.35);
    for (const id of ["mover", "alcance", "objetivo", "peligro"])
      await expect(page.getByTestId(`capa-${id}`)).toBeVisible();
    expect(Number(await page.getByTestId("capa-alcance").getAttribute("data-alpha"))).toBe(
      CAPAS.alcance.alpha,
    );
    // Casillas de hierba libres: dos de movimiento, dos de alcance y una sin capa, a la vez.
    const mover: Cell[] = [
      [4, 1],
      [5, 1],
    ];
    const alcance: Cell[] = [
      [4, 3],
      [5, 3],
    ];
    const libre: Cell = [6, 1];
    await page.evaluate(
      ([m, a]) => window.__pdTablero?.resaltar?.({ move: m, reach: a, target: [] }),
      [mover, alcance] as const,
    );
    await expect
      .poll(async () => {
        const [m] = await grises(page, [mover[0] as Cell]);
        return m?.desv ?? 0;
      })
      .toBeGreaterThan(15);
    const [m1, m2, a1, a2, l] = await grises(page, [...mover, ...alcance, libre]);
    if (!m1 || !m2 || !a1 || !a2 || !l) throw new Error("sin medidas");
    const lm = (m1.media + m2.media) / 2;
    const la = (a1.media + a2.media) / 2;
    // Luminancia media: al menos un 10 % de diferencia.
    expect(Math.abs(lm - la) / Math.max(lm, la)).toBeGreaterThanOrEqual(0.1);
    // Trama: cada capa tiene mucha más variación que la hierba sin capa.
    for (const s of [m1, m2, a1, a2]) expect(s.desv).toBeGreaterThan(Math.max(15, l.desv * 1.5));
    await evidenciaGrises(page, "TC-665", "02-tablero-en-grises.png");
    writeFileSync(
      join(ROOT, "tests/evidence", FECHA, "TC-665", "03-medidas.json"),
      `${JSON.stringify({ mover: [m1, m2], alcance: [a1, a2], libre: l, lm, la }, null, 2)}\n`,
    );
    await evidencia(page, "capas-movimiento-y-alcance");
  });

  test("TC-666 [alternativo] sin casillas alcanzables Mover se apaga con su motivo; con la zona de peligro, las capas se superponen sin taparse", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    // El Soldado A1 empieza encajonado: Mover se ve apagado con el motivo y no resalta nada.
    await expect(page.locator('.accion[data-accion="mover"]')).toHaveAttribute(
      "data-disponible",
      "false",
    );
    await expect(page.getByTestId("accion-motivo-mover")).toHaveText("Sin casillas libres");
    await page.getByTestId("accion-mover").click();
    expect(await celdas(page, "mover")).toEqual([]);
    await evidencia(page, "mover-apagado-sin-casillas");
    // Zona de peligro con la tecla P: su capa y su detalle en la leyenda.
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    await expect(page.getByTestId("capa-peligro")).toHaveAttribute("data-activa", "true");
    await expect(page.getByTestId("leyenda-peligro")).toBeVisible();
    const peligro = JSON.parse(
      (await tablero(page).getAttribute("data-peligro-ahora-celdas")) ?? "[]",
    ) as Cell[];
    const libres = peligro.filter(([x, y]) => y >= 2 && y <= 7 && x >= 2);
    const [c1] = libres;
    if (!c1) throw new Error("sin casillas de peligro libres");
    // Casilla de hierba libre y fuera del peligro, para el alcance solo.
    const fuera = (
      [
        [4, 1],
        [5, 1],
        [6, 1],
        [4, 3],
        [5, 3],
      ] as Cell[]
    ).find(([x, y]) => !peligro.some((p) => p[0] === x && p[1] === y));
    if (!fuera) throw new Error("sin casilla fuera del peligro");
    const [antes] = await grises(page, [c1]);
    // Alcance encima de una casilla de peligro: se ve el alcance (cambia) sin tapar el peligro.
    await page.evaluate(
      ([c, f]) => window.__pdTablero?.resaltar?.({ move: [], reach: [c, f], target: [] }),
      [c1, fuera] as const,
    );
    await expect
      .poll(async () => Math.abs(((await grises(page, [c1]))[0]?.r ?? 0) - (antes?.r ?? 0)))
      .toBeGreaterThan(5);
    const [encima, soloAlcance] = await grises(page, [c1, fuera]);
    if (!encima || !soloAlcance || !antes) throw new Error("sin medidas");
    // El magenta del peligro sigue debajo: más azul que el alcance solo sobre hierba.
    expect(encima.b - soloAlcance.b).toBeGreaterThan(8);
    writeFileSync(
      join(ROOT, "tests/evidence", FECHA, "TC-666", "04-medidas.json"),
      `${JSON.stringify({ peligro: antes, peligroYAlcance: encima, soloAlcance }, null, 2)}\n`,
    );
    await evidenciaGrises(page, "TC-666", "03-peligro-y-alcance-en-grises.png");
    await evidencia(page, "peligro-y-alcance-superpuestos");
  });
});

test.describe("DEC-077 unidades en el tablero (U1-05)", () => {
  test("TC-667 en práctica, hot-seat, tutorial y puzle toda unidad se pinta con su sprite (ninguna con inicial) y quien prepara un ataque lleva su insignia", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    const modos = [
      `/?modo=practica&semilla=7&${RAPIDO}`,
      `/?modo=practica&semilla=7&${RAPIDO}&ejercito=druid,assassin,mage`,
      HOTSEAT,
      `/?modo=tutorial&leccion=1&${RAPIDO}`,
      `/?modo=puzle&id=alcance&${RAPIDO}`,
    ];
    for (const [i, url] of modos.entries()) {
      await page.goto(url);
      await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
      await expect
        .poll(async () => Object.keys(await page.evaluate(() => window.__pdFiguras?.() ?? {})))
        .not.toHaveLength(0);
      const figuras = await page.evaluate(() => window.__pdFiguras?.() ?? {});
      for (const f of Object.values(figuras)) expect(f).toMatch(/^sprite\./);
      if (url.includes("druid")) expect(Object.values(figuras)).toContain("sprite.druid.1");
      await evidencia(page, `modo-${i + 1}`);
    }
    // Insignia de preparación sobre quien tiene un ataque preparado en curso.
    await page.goto(HOTSEAT);
    await listo(page);
    const preparado = page.locator('[data-testid="pila-entrada"][data-tipo="ataque-preparado"]');
    await jugarHasta(page, async () => (await preparado.count()) > 0);
    const atacante = (await preparado.first().getAttribute("data-unidad")) ?? "";
    expect(await page.evaluate(() => window.__pdPreparando?.() ?? [])).toContain(atacante);
    await evidencia(page, "insignia-de-preparacion");
  });
});

test.describe("DEC-077 panel de unidad, barra de acciones, pronóstico y registro (U1-06, U1-07)", () => {
  test("TC-668 el panel de unidad enseña retrato, PV y PM, los ocho atributos con icono y la ayuda de la tabla única, armas con coste en UT y «Ficha completa»", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    const panel = page.locator(".panel-unidad");
    const activa = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
    await expect(panel).toHaveAttribute("data-unidad", activa);
    await expect(panel).toHaveAttribute("data-activa", "true");
    await expect(panel.locator(".pd-retrato")).toHaveCount(1);
    await expect(panel.locator(".pu-barra--pv")).toBeVisible();
    await expect(panel.locator(".pu-barra--pm")).toBeVisible();
    const attrs = panel.locator(".pu-atributo");
    await expect(attrs).toHaveCount(8);
    for (const [attr, icono] of Object.entries(ICONO_ATRIBUTO)) {
      const fila = panel.locator(`.pu-atributo[data-attr="${attr}"]`);
      await expect(fila.getByTestId(`icono-${icono}`)).toBeVisible();
      await expect(fila.locator(".pu-valor")).not.toBeEmpty();
    }
    await panel.locator('.pu-atributo[data-attr="FUE"] .pd-ayuda-ancla').hover();
    await expect(page.getByTestId("ayuda")).toContainText(AYUDA["ui.attr.fue"]?.texto ?? "-");
    await evidencia(page, "panel-con-tooltip-de-fuerza");
    await expect(panel.locator(".pu-arma").first()).toContainText("UT");
    // «Ficha completa» sin `onUnitInfo`: abre la ficha de esa unidad en un popup (U2-02).
    await page.getByTestId("accion-ficha-completa").click();
    await expect(page.getByRole("dialog").getByTestId("ficha")).toHaveAttribute(
      "data-unidad",
      activa,
    );
    await evidencia(page, "ficha-completa");
    // Pulsar una unidad rival del tablero la enseña en el panel («Unidad señalada»).
    const pos = JSON.parse(
      await page.evaluate(() => JSON.stringify(Object.keys(window.__pdFiguras?.() ?? {}))),
    ) as string[];
    expect(pos).toContain("B1");
    await page.getByTestId("popup-cerrar").click();
    await clicCelda(page, [9, 9]);
    await expect(panel).toHaveAttribute("data-unidad", "B1");
    await expect(panel).toHaveAttribute("data-activa", "false");
    await evidencia(page, "unidad-senalada");
  });

  test("TC-669 [alternativo] una acción no disponible se ve apagada con su motivo, nunca oculta", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    // Al empezar, el arma no tiene a nadie al alcance: apagada, visible y con su motivo.
    const arma = page.locator('.accion[data-accion^="weapon."]').first();
    await expect(arma).toBeVisible();
    await expect(arma).toHaveAttribute("data-disponible", "false");
    await expect(arma.locator(".accion-motivo")).toHaveText("Sin objetivo al alcance");
    await expect(arma.locator("button")).toHaveAttribute("aria-describedby", /^motivo-weapon\./);
    await evidencia(page, "arma-sin-objetivo");
    // Tras mover, Mover queda desactivado con «Ya ha movido».
    for (let i = 0; i < 6; i++) {
      if (
        (await page.locator('.accion[data-accion="mover"]').getAttribute("data-disponible")) ===
        "true"
      )
        break;
      await page.getByTestId("accion-esperar").click();
      await listo(page);
    }
    await page.getByTestId("accion-mover").click();
    await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
    await clicCelda(page, (await celdas(page, "mover"))[0] as Cell);
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await expect(page.getByTestId("accion-mover")).toBeDisabled();
    await expect(page.getByTestId("accion-motivo-mover")).toHaveText("Ya ha movido");
    await evidencia(page, "mover-tras-mover");
  });

  test("TC-670 el pronóstico enseña su estado vacío y cada línea del registro lleva su icono", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    await expect(page.locator(".pronostico--inicial")).toHaveText(
      /Elige un arma y un objetivo para ver el pronóstico/,
    );
    await evidencia(page, "pronostico-vacio");
    await page.getByTestId("accion-esperar").click();
    await listo(page);
    const lineas = page.getByTestId("registro-linea");
    expect(await lineas.count()).toBeGreaterThan(1);
    for (const l of await lineas.all()) {
      await expect(l).toHaveAttribute("data-icono", /^ui\./);
      await expect(l.locator(".registro-icono [data-arte]") /* EXP-ARTE: PNG o SVG */).toHaveCount(
        1,
      );
    }
    await expect(
      page.locator('[data-testid="registro-linea"][data-icono="ui.combate.terminar"]'),
    ).not.toHaveCount(0);
    await evidencia(page, "registro-con-iconos");
  });
});

test.describe("DEC-077 regresión de los demás modos con la pantalla nueva (U1-08)", () => {
  test("TC-671 práctica y hot-seat se juegan de principio a fin con la pantalla nueva", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    for (const url of [
      `/?modo=practica&semilla=3&${RAPIDO}`,
      `/?modo=hotseat&semilla=3&${RAPIDO}`,
    ]) {
      await page.goto(url);
      await listo(page);
      await expect(linea(page)).toBeVisible();
      await expect(marco(page)).toBeVisible();
      await expect(page.locator(".panel-unidad")).toBeVisible();
      await evidencia(page, `${url.includes("practica") ? "practica" : "hotseat"}-inicio`);
      await iaPorMi(page);
      await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 180_000 });
      await expect(linea(page)).toHaveAttribute("data-terminada", "true");
      await evidencia(page, `${url.includes("practica") ? "practica" : "hotseat"}-fin`);
    }
  });

  test("TC-672 en el tutorial y en un puzle la guía y los marcos de casilla objetivo siguen viéndose con la pantalla nueva", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/?modo=tutorial&leccion=1&${RAPIDO}`);
    const guia = page.getByTestId("guia-tutorial");
    await expect(guia).toHaveAttribute("data-paso", "1", CARGA);
    await listo(page);
    await expect(guia).toBeVisible();
    await expect(page.getByTestId("guia-paso")).toBeVisible();
    await expect(tablero(page)).toHaveAttribute("data-guia-celdas", "[[6,2]]");
    // EXP-CARTUCHO: la guía flota sobre el tablero (ventana flotante), pero no tapa la casilla que señala.
    const objetivoGuia = await puntoDe(page, [6, 2]);
    expect(
      solapan(await caja(guia), {
        x: objetivoGuia.x - 4,
        y: objetivoGuia.y - 4,
        width: 8,
        height: 8,
      }),
    ).toBe(false);
    await evidencia(page, "tutorial-guia-y-marco");
    // Puzle «alcance»: mover a (4,6) y disparar al Soldado en (4,3).
    await page.goto(`/?modo=puzle&id=alcance&${RAPIDO}`);
    await expect(page.getByTestId("puzle")).toBeVisible(CARGA);
    await listo(page);
    await expect(linea(page)).toBeVisible();
    await evidencia(page, "puzle-inicio");
    await page.getByTestId("accion-mover").click();
    await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
    await clicCelda(page, [4, 6]);
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await page.getByTestId("accion-weapon.bow").click();
    await expect.poll(async () => (await celdas(page, "objetivo")).length).toBeGreaterThan(0);
    await clicCelda(page, [4, 3]);
    await expect(page.getByTestId("puzle-resultado")).toBeVisible(CARGA);
    await evidencia(page, "puzle-resuelto");
  });
});

test.describe("DEC-077 avisos de combate y ficha en popup (U2-01, U2-02)", () => {
  test("TC-765 una unidad marcada en `avisos` enseña su insignia con el texto en el tablero y en la línea de tiempo", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    const insignias = page.getByTestId("capa-aviso");
    const enLinea = page.getByTestId("tl-aviso");
    await expect(insignias).toHaveCount(0);
    await expect(enLinea).toHaveCount(0);
    await evidencia(page, "sin-avisos");
    // El gancho de pruebas hace lo mismo que pasar `avisos` a MatchScreen.
    await page.evaluate(() => window.__pdAvisos?.({ B1: "Lleva Sentencia", Z9: "No existe" }));
    await expect(insignias).toHaveCount(1);
    const enTablero = page.locator('[data-testid="capa-aviso"][data-unidad="B1"]');
    await expect(enTablero).toBeVisible();
    // La insignia está sobre la casilla de B1.
    const pos = JSON.parse((await enTablero.getAttribute("data-pos")) ?? "[0,0]") as Cell;
    const centro = await puntoDe(page, pos);
    const b = await caja(enTablero);
    const lado = (await caja(tablero(page).locator("canvas"))).width / 10;
    expect(Math.abs(b.x + b.width / 2 - centro.x)).toBeLessThan(lado);
    expect(Math.abs(b.y + b.height / 2 - centro.y)).toBeLessThan(lado);
    await enTablero.hover();
    await expect(page.getByTestId("ayuda")).toContainText("Lleva Sentencia");
    await evidencia(page, "insignia-en-el-tablero");
    // En la línea de tiempo, solo las fichas de B1 llevan la insignia y su tooltip dice el aviso.
    await expect(enLinea.first()).toBeVisible();
    for (const id of await enLinea.evaluateAll((els) =>
      els.map((e) => e.getAttribute("data-unidad")),
    ))
      expect(id).toBe("B1");
    const ficha = page.locator('[data-testid="pila-entrada"][data-unidad="B1"]').first();
    await page.mouse.move(2, 2);
    await ficha.hover();
    await expect(page.getByTestId("ayuda")).toContainText("Lleva Sentencia");
    await evidencia(page, "insignia-en-la-linea-de-tiempo");
    await page.evaluate(() => window.__pdAvisos?.(null));
    await expect(insignias).toHaveCount(0);
    await expect(enLinea).toHaveCount(0);
    await evidencia(page, "avisos-quitados");
  });

  test("TC-767 «Ficha completa» abre la ficha en un popup que se cierra con Escape y devuelve el foco", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/?modo=practica&semilla=7&${RAPIDO}`);
    await listo(page);
    // No hay ficha fija en la columna lateral.
    await expect(page.getByTestId("ficha")).toHaveCount(0);
    await evidencia(page, "sin-ficha-fija");
    const activa = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
    const boton = page.getByTestId("accion-ficha-completa");
    await boton.click();
    const popup = page.getByRole("dialog");
    await expect(popup).toBeVisible();
    await expect(popup).toHaveAttribute("aria-modal", "true");
    await expect(popup.getByTestId("ficha")).toHaveAttribute("data-unidad", activa);
    await expect(popup.getByTestId("ficha-atributos")).toBeVisible();
    await expect(popup.getByTestId("ficha-pv")).toHaveText(/^PV \d+\/\d+$/);
    await expect(popup.getByTestId("ficha-cerrar")).toHaveCount(0);
    await evidencia(page, "ficha-en-popup");
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
    await expect(boton).toBeFocused();
    await evidencia(page, "cerrada-con-escape");
    // Una rival: la ficha se abre fijada en ella y «ver la activa» cambia sin cerrar el diálogo.
    await clicCelda(page, [9, 9]);
    await expect(boton).toHaveAttribute("data-unidad", /^B\d$/);
    await boton.click();
    await expect(popup.getByTestId("ficha")).toHaveAttribute("data-unidad", /^B\d$/);
    await expect(popup.getByTestId("ficha")).toContainText("bando rojo"); // A-14 (ola 6)
    await evidencia(page, "ficha-rival");
    await popup.getByTestId("ficha-cerrar").click();
    await expect(popup.getByTestId("ficha")).toHaveAttribute("data-unidad", activa);
    await popup.getByTestId("popup-cerrar").click();
    await expect(popup).toHaveCount(0);
    await expect(page.getByTestId("ficha")).toHaveCount(0);
    await evidencia(page, "cerrada-con-el-aspa");
  });
});

/** Posición del cursor de casilla del teclado (U3-01), o null si no hay cursor. */
async function posCursor(page: Page): Promise<Cell | null> {
  const c = page.getByTestId("cursor-teclado");
  if ((await c.count()) === 0) return null;
  return JSON.parse((await c.getAttribute("data-pos")) ?? "null") as Cell | null;
}

const enCeldas = (cs: readonly Cell[], c: Cell | null) =>
  !!c && cs.some((d) => d[0] === c[0] && d[1] === c[1]);

/** Orden de la entrada de la línea de tiempo que tiene el foco (null si el foco no está en ella). */
async function ordenEnfocado(page: Page): Promise<number | null> {
  return page.evaluate(() => {
    const li = document.activeElement?.closest<HTMLElement>('[data-testid="tl-lista-entrada"]');
    return li ? Number(li.dataset.orden) : null;
  });
}

/** Borde de foco del elemento enfocado (ESP-011 §7: borde dorado de 3 px). */
async function bordeFoco(page: Page): Promise<{ estilo: string; ancho: string }> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!(el instanceof HTMLElement)) return { estilo: "", ancho: "" };
    const cs = getComputedStyle(el);
    return { estilo: cs.outlineStyle, ancho: cs.outlineWidth };
  });
}

const quitarFoco = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

/** Pulsa Intro (terminar) hasta que la unidad activa pueda mover; espera a cada activación. */
async function hastaPoderMover(page: Page): Promise<void> {
  for (let i = 0; i < 12; i++) {
    if (
      (await page.locator('.accion[data-accion="mover"]').getAttribute("data-disponible")) ===
      "true"
    )
      return;
    const n = await enviadas(page);
    await page.keyboard.press("Enter");
    await expect.poll(() => enviadas(page)).toBe(n + 1);
    await listo(page);
  }
  throw new Error("ninguna unidad puede mover");
}

test.describe("DEC-077 accesibilidad del combate (U3-01)", () => {
  test("TC-812 una activación completa solo con teclado (mover, deshacer, atacar y terminar), atajos H, F y P, la línea de tiempo con el tabulador, foco visible y zonas de 40 × 40 px", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOTSEAT);
    await listo(page);
    await evidencia(page, "inicio");

    // Zonas pulsables de 40 × 40 px como mínimo: todos los botones visibles y el conmutador de la IA.
    const pulsables = page.locator(
      '[data-testid="partida"] button, [data-testid="partida"] .conmutador-ia',
    );
    let medidos = 0;
    for (const b of await pulsables.all()) {
      if (!(await b.isVisible())) continue;
      const c = await caja(b);
      expect(c.width, (await b.getAttribute("data-testid")) ?? "").toBeGreaterThanOrEqual(39.5);
      expect(c.height, (await b.getAttribute("data-testid")) ?? "").toBeGreaterThanOrEqual(39.5);
      medidos++;
    }
    expect(medidos).toBeGreaterThan(8);

    // La línea de tiempo se recorre con el tabulador en orden de actuación, con foco visible y tooltip.
    const entradas = page.getByTestId("tl-lista-entrada");
    const n = await entradas.count();
    expect(n).toBeGreaterThan(2);
    await entradas.first().locator(".pd-ayuda-ancla").focus();
    for (let k = 1; k <= n; k++) {
      if (k > 1) await page.keyboard.press("Tab");
      expect(await ordenEnfocado(page)).toBe(k);
      if (k === 1) await expect(page.getByTestId("ayuda")).toContainText("Orden 1:");
      if (k === 2) {
        expect(await bordeFoco(page)).toEqual({ estilo: "solid", ancho: "3px" });
        await expect(page.getByTestId("ayuda")).toContainText("Orden 2:");
        await evidencia(page, "linea-de-tiempo-con-el-tabulador");
      }
    }
    await page.keyboard.press("Tab");
    expect(await ordenEnfocado(page)).toBeNull();
    await quitarFoco(page);

    // H abre la leyenda; F, la ficha de la unidad activa; Escape los cierra. P conmuta la zona de peligro.
    await page.keyboard.press("h");
    await expect(page.getByTestId("leyenda")).toBeVisible();
    await evidencia(page, "h-leyenda");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("leyenda")).toHaveCount(0);
    const activa = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
    await page.keyboard.press("f");
    const popup = page.getByRole("dialog");
    await expect(popup.getByTestId("ficha")).toHaveAttribute("data-unidad", activa);
    await evidencia(page, "f-ficha-de-la-activa");
    // Con el popup abierto, los atajos no actúan detrás de él.
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
    await quitarFoco(page);
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    await evidencia(page, "p-zona-de-peligro");
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");

    // Mover con el teclado: 1 elige Mover, las flechas llevan el cursor e Intro elige la casilla.
    await hastaPoderMover(page);
    const unidad = page.getByTestId("unidad-activa");
    const desde = (await unidad.getAttribute("data-pos")) ?? "";
    await page.keyboard.press("1");
    await expect(page.getByTestId("accion-mover")).toHaveAttribute("aria-pressed", "true");
    const mover = await celdas(page, "mover");
    expect(mover.length).toBeGreaterThan(0);
    expect(await posCursor(page)).toBeNull();
    await page.keyboard.press("ArrowRight");
    const c0 = await posCursor(page);
    expect(enCeldas(mover, c0)).toBe(true);
    // Las flechas mueven el cursor casilla a casilla; volver deja el cursor donde estaba.
    const [ida, vuelta] =
      (c0?.[0] ?? 0) > 0 ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    await page.keyboard.press(ida);
    expect(await posCursor(page)).not.toEqual(c0);
    await page.keyboard.press(vuelta);
    expect(await posCursor(page)).toEqual(c0);
    await expect(page.getByTestId("cursor-teclado")).toBeVisible();
    await evidencia(page, "cursor-de-casilla");
    await page.keyboard.press("Enter");
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await expect(unidad).toHaveAttribute("data-pos", `${c0?.[0]},${c0?.[1]}`);
    await expect(page.getByTestId("panel-acciones")).toHaveAttribute("data-borrador", "true");
    await evidencia(page, "movida-con-intro");
    // Z deshace el movimiento en borrador.
    await page.keyboard.press("z");
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await expect(unidad).toHaveAttribute("data-pos", desde);
    await expect(page.getByTestId("deshacer")).toHaveCount(0);
    await evidencia(page, "z-deshace");
    // Otra vez, y ahora Intro (sin acción elegida) termina la activación: se confirman mover y terminar.
    await page.keyboard.press("1");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("panel-acciones")).toHaveAttribute("data-borrador", "true");
    const confirmadas = () =>
      page
        .getByTestId("panel-acciones")
        .getAttribute("data-intenciones-confirmadas")
        .then((v) => Number(v));
    const c1 = await confirmadas();
    await page.keyboard.press("Enter");
    await expect.poll(confirmadas).toBe(c1 + 2);
    await listo(page);
    await evidencia(page, "intro-termina");

    // Atacar con el teclado: con un arma con objetivo, su número la elige y el cursor va al objetivo.
    // Solo un arma (no un hechizo): «atacar».
    const conObjetivo = async () => {
      const acciones = await page
        .locator(".acciones .accion[data-accion]")
        .evaluateAll((els) =>
          els.map((e) => [e.getAttribute("data-tipo"), e.getAttribute("data-disponible")]),
        );
      return acciones.findIndex(([tipo, disp], i) => i < 6 && disp === "true" && tipo === "arma");
    };
    await jugarHasta(page, async () => (await conObjetivo()) >= 0);
    await listo(page);
    const i = await conObjetivo();
    expect(i).toBeGreaterThanOrEqual(0);
    const id =
      (await page.locator(".acciones .accion[data-accion]").nth(i).getAttribute("data-accion")) ??
      "";
    await quitarFoco(page);
    await page.keyboard.press(String(i + 1));
    await expect(page.getByTestId(`accion-${id}`)).toHaveAttribute("aria-pressed", "true");
    const objetivos = await celdas(page, "objetivo");
    expect(objetivos.length).toBeGreaterThan(0);
    await page.keyboard.press("ArrowRight");
    expect(enCeldas(objetivos, await posCursor(page))).toBe(true);
    await expect(page.getByTestId("pronostico")).toBeVisible();
    await evidencia(page, "cursor-sobre-el-objetivo");
    const antes = await enviadas(page);
    await page.keyboard.press("Enter");
    await expect.poll(() => enviadas(page)).toBe(antes + 1);
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    expect(await posCursor(page)).toBeNull();
    await evidencia(page, "fin-ataque-con-intro");
  });

  test("TC-814 [alternativo] escribiendo en el chat de una partida en línea, ningún atajo actúa; al salir del campo vuelven", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/?falso=1&retardo=300&ia=40&anim=0&semilla=7");
    await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
    await page.getByTestId("login-fake-nombre").fill("Ana");
    await page.getByTestId("login-fake").click();
    const confirmar = page.getByTestId("alias-confirmar");
    await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
    if (await confirmar.isVisible()) await confirmar.click();
    await page.getByTestId("entrar-lobby").click();
    await page.getByTestId("crear-ia").check();
    await page.getByTestId("crear-partida").click();
    const sala = page.getByTestId("sala");
    await expect(sala).toHaveAttribute("data-fase", "INVITADO", { timeout: 10_000 });
    await page.getByTestId("aceptar").click();
    await expect(sala).toHaveAttribute("data-fase", "EJERCITOS", { timeout: 10_000 });
    for (const [unidad, rango] of [
      ["unit.archer", 4],
      ["unit.mage", 2],
      ["unit.archer", 2],
      ["unit.mage", 1],
    ] as const) {
      await page.getByTestId("rango-nuevo").selectOption(String(rango));
      await page.getByTestId(`anadir-${unidad}`).click();
    }
    await page.getByTestId("enviar-ejercito").click();
    await expect(sala).toHaveAttribute("data-fase", "MAPA", { timeout: 10_000 });
    await page.getByTestId("mapa-map.colinas_14x10").click();
    await expect(sala).toHaveAttribute("data-fase", "DESPLIEGUE", { timeout: 10_000 });
    await page.getByTestId("despliegue-auto").click();
    await expect(sala).toHaveAttribute("data-fase", "LISTOS", { timeout: 10_000 });
    await page.getByTestId("listo").click();
    await expect(page.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "online");
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await evidencia(page, "inicio-partida-en-linea");

    // Se escribe en el chat de la partida letras y números que son atajos, e Intro envía el mensaje.
    const acciones = page.getByTestId("panel-acciones");
    const enviadasAntes = await acciones.getAttribute("data-intenciones-enviadas");
    const texto = page.getByTestId("chat-partida-texto");
    await texto.click();
    await page.keyboard.type("hfpz 123456");
    await expect(texto).toHaveValue("hfpz 123456");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await expect(page.getByTestId("leyenda")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("cursor-teclado")).toHaveCount(0);
    await evidencia(page, "escribiendo-en-el-chat");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("chat-partida")).toContainText("Ana: hfpz 123456");
    await expect(texto).toBeFocused();
    await expect(acciones).toHaveAttribute("data-intenciones-enviadas", enviadasAntes ?? "0");
    await expect(page.getByTestId("accion-mover")).not.toHaveAttribute("aria-pressed", "true");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await expect(page.getByTestId("leyenda")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await evidencia(page, "mensaje-enviado-sin-atajos");

    // Fuera del campo de texto, los atajos vuelven a actuar.
    await quitarFoco(page);
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    await page.keyboard.press("h");
    await expect(page.getByTestId("leyenda")).toBeVisible();
    await evidencia(page, "fin-atajos-fuera-del-campo");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("leyenda")).toHaveCount(0);
  });
});
