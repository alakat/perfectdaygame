// Ola 1 de feedback del combate (okf/plan/ANALISIS-feedback-y-dano.md y PENDIENTES-exp-cartucho.md):
// D-6 previsión sobre la barra de vida (TC-970 letal seguro, TC-971 letal posible y movimiento en borrador, TC-972
// contraataque sobre tu unidad, TC-973 barra verde al 100 % y roja al perder vida), D-8 bocadillo sencillo y arma
// descrita por su daño (TC-970..TC-972, TC-974), P-11 ataque preparado (TC-975 previsión diferida y «cargando»,
// TC-976 impacto, TC-977 fallo con su motivo) y A-08 estados (TC-978 se aplica y hechizo lanzado, TC-979 actúa y
// expira). TC-967..TC-969 son los unitarios (apps/client/test/exp-ola1-combate.test.ts). Todo a 1280×720, la pantalla
// pequeña de Miki. Evidencias en tests/evidence/<fecha>/EXP-OLA1/<TC>/ y copia para revisión en
// okf/arte/exp-arte/o1c-<TC>-NN-*.png (PD_CAPTURAS cambia esa carpeta).
//
// DEC-096 (ola 2): el spec vale para el conjunto de reglas activo. Con el núcleo del daño v2 (sin tiradas) el daño es
// una sola cifra: un tramo en la barra, «Quita N PV», «Lo deja en X PV» o «Lo derriba», y el crítico dice su causa;
// con las reglas originales (PD_REGLAS=v1) se comprueban las bandas. Las capturas de v2 llevan el prefijo `o2-` y
// sus evidencias van a EXP-OLA1/; las de v1, `o1c-` y EXP-OLA1-v1/.
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rulesetById } from "../../packages/content/src/index";
import { step, type Cell, type PrevisionGolpe } from "../../packages/rules-core/src/index";
import { cifraRecortada, textoImporte } from "../../apps/client/src/game/prevision";
import { jugadaIa } from "./ajustes";
import { escenario, previsto, type Escenario } from "./combate-fixtures";
import { FECHA, tcDe } from "./evidence";
import { inyectarBatalla } from "./senda-fixtures";

const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");
const REGLAS = rulesetById();
/** DEC-096: sin tirada de impacto ni de crítico (reglas v2) el daño de un golpe es una sola cifra. */
const SIN_AZAR = REGLAS.piezas.d1 && REGLAS.piezas.d2;
const PREFIJO = process.env.PD_CAPTURAS_PREFIJO ?? (SIN_AZAR ? "o2-" : "o1c-");
const CARPETA = SIN_AZAR ? "EXP-OLA1" : "EXP-OLA1-v1";
/** Cifra principal de un golpe: lo normal (banda típica) o, sin azar, un solo número. */
const cifra = (g: PrevisionGolpe) =>
  g.min === g.max ? String(g.min) : `${g.tipico.p10}–${g.tipico.p90}`;

const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, CARPETA, tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const nombre = `${String(n).padStart(2, "0")}-${paso}.png`;
      const path = join(dir, nombre);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `${PREFIJO}${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

// La pantalla pequeña de Miki.
test.use({ viewport: { width: 1280, height: 720 } });

const RIVAL_LEJOS: readonly (readonly [string, Cell])[] = [
  ["B1", [13, 4]],
  ["B2", [13, 9]],
  ["B3", [13, 2]],
];

interface Rotulo {
  readonly tipo: string;
  readonly unitId: string;
  readonly texto: string;
  readonly detalle?: string;
  readonly stateId?: string;
}

interface Golpe {
  readonly unitId: string;
  readonly kind: string;
  readonly text: string;
  readonly sub?: string;
}

interface Ganchos {
  __pdGolpes?: () => readonly Golpe[];
  __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
  __pdBarras?: () => Record<string, { pv: number; maxPv: number; tono: string; color: number }>;
  __pdRotulos?: () => readonly Rotulo[];
  __pdCargas?: () => readonly {
    attackerId: string;
    targetId: string;
    actionId: string;
    ut: number;
    celdas: readonly Cell[];
  }[];
}

const barras = (page: Page) =>
  page.evaluate(() => (window as unknown as Ganchos).__pdBarras?.() ?? {});
const rotulos = (page: Page) =>
  page.evaluate(() => [...((window as unknown as Ganchos).__pdRotulos?.() ?? [])]);
const golpes = (page: Page) =>
  page.evaluate(() => [...((window as unknown as Ganchos).__pdGolpes?.() ?? [])]);
const cargas = (page: Page) =>
  page.evaluate(() => [...((window as unknown as Ganchos).__pdCargas?.() ?? [])]);

async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
}

async function senalar(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(
    ([x, y]) => (window as unknown as Ganchos).__pdTablero?.cellToClient(x, y) ?? null,
    [c[0], c[1]] as const,
  );
  if (!p) throw new Error("tablero no montado");
  await page.mouse.move(p.x, p.y);
}

async function pulsarCasilla(page: Page, c: Cell): Promise<void> {
  await senalar(page, c);
  await page.mouse.down();
  await page.mouse.up();
}

/** Abre la batalla de La Senda de la escena y espera al turno del jugador. */
async function abrir(page: Page, e: Escenario, anim = 0): Promise<void> {
  await inyectarBatalla(page, e.listo());
  await page.goto(`/?modo=senda&anim=${anim}&ia=40`);
  await page.getByTestId("senda-continuar").click();
  await listo(page);
  await page.mouse.move(2, 2);
}

async function dentroDeLaVentana(page: Page, l: Locator): Promise<void> {
  const b = await l.boundingBox();
  const v = page.viewportSize();
  if (!b || !v) throw new Error("sin caja");
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(v.width);
  expect(b.y + b.height).toBeLessThanOrEqual(v.height);
}

/** Espera a que el tablero enseñe un rótulo de ese tipo (con animaciones) y lo devuelve. */
async function esperarRotulo(page: Page, tipo: string, desde = 0): Promise<Rotulo> {
  await expect
    .poll(async () => (await rotulos(page)).slice(desde).some((r) => r.tipo === tipo), {
      timeout: 30_000,
      intervals: [60],
    })
    .toBe(true);
  const r = (await rotulos(page)).slice(desde).find((x) => x.tipo === tipo);
  if (!r) throw new Error(`sin rótulo ${tipo}`);
  return r;
}

async function lineasDelRegistro(page: Page): Promise<string[]> {
  return page.getByTestId("registro-linea").evaluateAll((els) =>
    els.map((el) => {
      // El detalle de tiradas va en un hijo aparte: aquí interesa la frase.
      const t = el.querySelector(".registro-texto");
      const d = t?.querySelector(".registro-detalle");
      return (t?.textContent ?? "").replace(d?.textContent ?? "\u0000", "").trim();
    }),
  );
}

/** Rivales vivos de la escena: la primera batalla trae tres con las reglas originales y dos con v2 (DEC-096). */
const rivales = (e: Escenario): string[] =>
  e.state.unitOrder.filter((id) => e.state.units[id]?.side === "B" && e.state.units[id]?.alive);

/** Aparta a los rivales que no están en `salvo` y deja a todos para el final del orden de activación. */
function apartar(e: Escenario, salvo: readonly string[] = []): void {
  rivales(e).forEach((id, i) => {
    const lejos = RIVAL_LEJOS.find(([r]) => r === id)?.[1] ?? RIVAL_LEJOS[i]?.[1];
    if (!salvo.includes(id) && lejos) e.mover(id, lejos);
    e.activarEn(id, 50 + i);
  });
}

const pvDe = (e: Escenario, id: string) => {
  const u = e.state.units[id];
  if (!u) throw new Error(`sin ${id}`);
  return { pv: u.maxPv - u.damage, max: u.maxPv };
};

/**
 * Asesino activo junto a dos rivales: `herido` (malherido: lo derriba seguro) y B1 entero (con azar, puede
 * derribarlo; sin azar, no lo derriba). El herido es el último rival de la escena.
 */
function duelo(): { e: Escenario; asesino: string; mago: string; goliath: string; herido: string } {
  const e = escenario();
  const [mago, asesino, goliath] = [e.id("unit.mage"), e.id("unit.assassin"), e.id("unit.goliath")];
  const herido = rivales(e).at(-1) ?? "B2";
  e.mover(asesino, [9, 6]).mover(herido, [10, 6]).mover("B1", [9, 7]);
  // Con v2 hay un rival menos y la cámara encuadra más cerca: el Goliath, a la izquierda, deja el duelo en el centro
  // del escenario (si no, el menú de acciones taparía al Asesino y a B1 a 1280×720).
  e.mover(mago, [12, 6]).mover(goliath, SIN_AZAR ? [5, 9] : [12, 3]);
  // Con las reglas originales, 40 de 200 PV; con v2 (PV = VIT × 30), 20 de 30.
  e.dejarEnPv(herido, Math.round(pvDe(e, herido).max * (SIN_AZAR ? 2 / 3 : 0.2)));
  e.activarEn(asesino, 1).activarEn(mago, 2).activarEn(goliath, 31);
  apartar(e, [herido, "B1"]);
  return { e, asesino, mago, goliath, herido };
}

const DAGA = "weapon.poisoned_knife";

test.describe("D-6 y D-8 previsión sobre la barra de vida y bocadillo sencillo", () => {
  test("TC-970 letal seguro: tramo sólido hasta vaciar la barra, calavera y «Lo derriba», sin «Acierto 100 %»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const { e, asesino, herido } = duelo();
    const p = previsto(e, asesino, DAGA, herido);
    const g = p.objetivo;
    if (!g) throw new Error("sin objetivo");
    expect(g.letal.seguro).toBe(true);
    const { pv, max } = pvDe(e, herido);
    expect(g.maxPv).toBe(max);
    await abrir(page, e);
    await page.getByTestId(`accion-${DAGA}`).click();
    await senalar(page, [10, 6]);
    // Tablero: la barra del herido enseña el daño seguro (todo lo que le queda) y la calavera.
    const barra = page.locator(`[data-testid="prevision-barra"][data-unidad="${herido}"]`);
    await expect(barra).toBeVisible();
    await expect(barra).toHaveAttribute("data-letal", "seguro");
    await expect(barra).toHaveAttribute("data-seguro", String(pv));
    await expect(barra).toHaveAttribute("data-posible", "0");
    await expect(
      barra.locator('[data-testid="prevision-letal"][data-letal="seguro"]'),
    ).toBeVisible();
    await expect(barra.getByTestId("prevision-diferido")).toHaveCount(0);
    const solido = await barra.locator(".prev-tramo--seguro").boundingBox();
    const queda = await barra.locator(".prev-tramo--queda").boundingBox();
    expect(solido?.width ?? 0).toBeGreaterThan(8);
    expect(queda?.width ?? 0).toBeLessThan(1);
    // Bocadillo: cifra principal, «Quita entre A y B (lo normal: C–D)», «Lo derriba» y una frase corta.
    const boc = page.getByTestId("cc-bocadillo");
    await expect(boc).toBeVisible();
    await dentroDeLaVentana(page, boc);
    await expect(page.getByTestId("cc-bocadillo-cifra")).toHaveAttribute("data-tipo", "fisico");
    // Ola 3.1: la cifra y la frase no pasan de la vida que le queda («Quita 60 PV (de 135)»).
    await expect(page.getByTestId("cc-bocadillo-cifra")).toContainText(cifraRecortada(g));
    // DEC-096: sin azar, una sola cifra; con las reglas originales, la banda y lo normal.
    await expect(page.getByTestId("pronostico-dano")).toHaveText(textoImporte(g));
    await expect(page.getByTestId("pronostico-muerte")).toHaveText("Lo derriba");
    await expect(page.getByTestId("pronostico")).toHaveAttribute("data-letal", "seguro");
    const frase = (await page.getByTestId("pronostico-frase").textContent()) ?? "";
    expect(frase).toMatch(/^Daga envenenadora 3 \+ tu Fuerza \d+ − su Resistencia \d+/);
    expect(frase.split(";").length).toBeLessThanOrEqual(3);
    // D-8: el acierto de un arma es siempre el 100 %: no se enseña.
    await expect(page.getByTestId("pronostico-acierto")).toHaveCount(0);
    expect(await boc.innerText()).not.toMatch(/Acierto|100 %|rango \d|~\d/);
    if (SIN_AZAR) {
      expect(await boc.innerText()).not.toMatch(/entre \d|lo normal|Puede derribar/);
      // Sin estado, apoyo ni preparación el golpe no es crítico: ni la frase ni el tablero lo marcan.
      expect(frase).not.toMatch(/Crítico/);
      await expect(page.getByTestId("cc-critico")).toHaveCount(0);
    }
    // Ventana de la unidad (la señalada): la misma previsión sobre su barra de vida.
    const panel = page.locator(`.panel-unidad[data-unidad="${herido}"]`);
    await expect(panel.locator(".pu-barra--pv")).toHaveAttribute("data-prevision", "seguro");
    await expect(panel.getByTestId("pu-prevision")).toHaveText(`pierde ${pv} PV`);
    await expect(panel.getByTestId("prevision-letal")).toHaveAttribute("data-letal", "seguro");
    await evidencia(page, "letal-seguro");
    // Al confirmar, cae.
    await pulsarCasilla(page, [10, 6]);
    await listo(page);
    expect((await barras(page))[herido]).toBeUndefined();
  });

  test("TC-971 golpe que no derriba seguro, también con el movimiento en borrador: con azar, tramo sólido y rayado, marca distinta y «Puede derribarlo»; sin azar, un solo tramo y «Lo deja en X PV»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const { e } = duelo();
    // B1 a dos casillas: hay que mover primero (borrador) para tenerlo al alcance.
    e.mover("B1", [9, 8]);
    await abrir(page, e);
    await page.getByTestId("accion-mover").click();
    await pulsarCasilla(page, [9, 7]);
    await listo(page);
    await expect(page.getByTestId("panel-acciones")).toHaveAttribute("data-borrador", "true");
    await page.getByTestId(`accion-${DAGA}`).click();
    await senalar(page, [9, 8]);
    const barra = page.locator('[data-testid="prevision-barra"][data-unidad="B1"]');
    await expect(barra).toBeVisible();
    const seguro = Number(await barra.getAttribute("data-seguro"));
    const posible = Number(await barra.getAttribute("data-posible"));
    const min = Number(await page.getByTestId("pronostico").getAttribute("data-golpe-min"));
    const max = Number(await page.getByTestId("pronostico").getAttribute("data-golpe-max"));
    const pv = Number(await page.getByTestId("pronostico").getAttribute("data-pv"));
    if (SIN_AZAR) {
      // DEC-096: daño determinista. Un solo tramo sólido, nada rayado, ninguna marca letal y una sola cifra.
      await expect(barra).toHaveAttribute("data-letal", "no");
      expect(min).toBe(max);
      expect(seguro).toBe(min);
      expect(posible).toBe(0);
      expect(seguro).toBeGreaterThan(0);
      expect(seguro).toBeLessThan(pv);
      expect(
        (await barra.locator(".prev-tramo--seguro").boundingBox())?.width ?? 0,
      ).toBeGreaterThan(4);
      expect((await barra.locator(".prev-tramo--posible").boundingBox())?.width ?? 0).toBeLessThan(
        1,
      );
      await expect(barra.getByTestId("prevision-letal")).toHaveCount(0);
      await expect(page.getByTestId("pronostico-dano")).toHaveText(`Quita ${min} PV`);
      await expect(page.getByTestId("pronostico-muerte")).toHaveText(
        new RegExp(`^\\s*Lo deja en ${pv - min} PV$`),
      );
      expect(await page.getByTestId("cc-bocadillo").innerText()).not.toMatch(
        /entre \d|lo normal|Puede derribar/,
      );
    } else {
      await expect(barra).toHaveAttribute("data-letal", "posible");
      const p90 = Number(await page.getByTestId("pronostico").getAttribute("data-normal-max"));
      expect(seguro).toBe(min);
      expect(seguro).toBeGreaterThan(0);
      expect(seguro).toBeLessThan(pv);
      expect(max).toBeGreaterThanOrEqual(pv);
      // El tramo rayado llega a lo normal (p90), sin pasar de la vida que le queda.
      expect(seguro + posible).toBe(Math.min(p90, pv));
      expect(
        (await barra.locator(".prev-tramo--seguro").boundingBox())?.width ?? 0,
      ).toBeGreaterThan(4);
      expect(
        (await barra.locator(".prev-tramo--posible").boundingBox())?.width ?? 0,
      ).toBeGreaterThan(4);
      // Marca distinta de la calavera segura: borde discontinuo e interrogación.
      const marca = barra.locator('[data-testid="prevision-letal"][data-letal="posible"]');
      await expect(marca).toBeVisible();
      await expect(marca).toContainText("?");
      await expect(page.getByTestId("pronostico-muerte")).toHaveText(
        /^\s*Puede derribarlo \(\d+ %\)$/,
      );
      await expect(page.getByTestId("pronostico-dano")).toHaveText(
        /^Quita entre \d+ y \d+ PV \((golpe de \d+–\d+; )?lo normal: \d+–\d+\)$/,
      );
    }
    await expect(page.getByTestId("pronostico-acierto")).toHaveCount(0);
    await dentroDeLaVentana(page, page.getByTestId("cc-bocadillo"));
    await evidencia(page, SIN_AZAR ? "no-derriba-con-borrador" : "letal-posible-con-borrador");
  });

  test("TC-972 contraataque: la barra de TU unidad enseña lo que te quitará la respuesta, y el desglose completo es opcional (tecla D)", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40&ejercito=soldier,soldier");
    // Juega con «Jugada de la IA» hasta que la espada tenga un rival (que contraataca) al alcance.
    let celda: Cell | null = null;
    for (let i = 0; i < 80 && !celda; i++) {
      await listo(page);
      await page.getByTestId("accion-weapon.blade").click();
      const obj = JSON.parse(
        (await page.getByTestId("tablero").getAttribute("data-resaltados-objetivo")) ?? "[]",
      ) as Cell[];
      if (obj[0]) {
        celda = obj[0];
        break;
      }
      await page.getByTestId("accion-weapon.blade").click();
      const antes = await page
        .getByTestId("panel-acciones")
        .getAttribute("data-intenciones-enviadas");
      await jugadaIa(page);
      await expect(page.getByTestId("panel-acciones")).not.toHaveAttribute(
        "data-intenciones-enviadas",
        antes ?? "",
      );
    }
    if (!celda) throw new Error("ningún rival al alcance de la espada");
    await senalar(page, celda);
    const pron = page.getByTestId("pronostico");
    await expect(pron).toHaveAttribute("data-contraataque", "true");
    const activa = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
    const objetivo = (await pron.getAttribute("data-objetivo")) ?? "";
    // Dos barras con previsión: la del objetivo y la de tu unidad (el contraataque).
    await expect(
      page.locator(`[data-testid="prevision-barra"][data-unidad="${objetivo}"]`),
    ).toBeVisible();
    const propia = page.locator(`[data-testid="prevision-barra"][data-unidad="${activa}"]`);
    await expect(propia).toBeVisible();
    await expect(propia).toHaveAttribute("data-contraataque", "true");
    expect(
      Number(await propia.getAttribute("data-seguro")) +
        Number(await propia.getAttribute("data-posible")),
    ).toBeGreaterThan(0);
    const contra = page.getByTestId("pronostico-contraataque");
    await expect(contra).toContainText(/responde con Espada: quita (entre )?\d+/i);
    await expect(page.getByTestId("pronostico-contra-resultado")).toHaveText(
      /^(Te deja en \d+(–\d+)? PV|Puede derribarte \(.+\)|Te derriba)$/,
    );
    // (Con v2 la frase puede empezar por la causa del crítico: un soldado al lado da su apoyo.)
    await expect(page.getByTestId("pronostico-frase")).toContainText(/Espada 3 \+ tu Fuerza/);
    await expect(page.getByTestId("pronostico-acierto")).toHaveCount(0);
    await expect(page.getByTestId("pronostico-detalle")).toHaveCount(0);
    await dentroDeLaVentana(page, page.getByTestId("cc-bocadillo"));
    await evidencia(page, "contraataque-sobre-tu-unidad");
    // El detalle completo es opcional: tecla D (o su botón); se quita igual.
    await page.keyboard.press("d");
    await expect(page.getByTestId("pronostico-detalle")).toBeVisible();
    await expect(page.getByTestId("pronostico-detalle")).toContainText("Fuerza del golpe");
    await expect(page.getByTestId("pronostico-detalle-boton")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await dentroDeLaVentana(page, page.getByTestId("cc-bocadillo"));
    await evidencia(page, "detalle-opcional");
    await page.keyboard.press("d");
    await expect(page.getByTestId("pronostico-detalle")).toHaveCount(0);
    // Sin señalar ninguna casilla se pronostica el rival más cercano: la ventana de tu unidad enseña la respuesta.
    await page.mouse.move(2, 2);
    const panel = page.locator(`.panel-unidad[data-unidad="${activa}"]`);
    await expect(panel.getByTestId("pu-prevision")).toHaveText(/^pierde \d+(–\d+)? PV$/);
    await evidencia(page, "ventana-de-tu-unidad");
  });

  test("TC-973 la barra de vida es verde solo con la vida completa y roja en cuanto falta algo, en el tablero y en la ventana", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const { e, herido, goliath } = duelo();
    const casi = pvDe(e, goliath).max - 1;
    e.dejarEnPv(goliath, casi); // le falta un solo punto: ya es roja
    const { pv: pvHerido, max: maxHerido } = pvDe(e, herido);
    await abrir(page, e);
    const VERDE = 0x55d16a;
    const ROJO = 0xe2533f;
    const b = await barras(page);
    expect(Object.keys(b).length).toBe(e.state.unitOrder.length);
    for (const [id, x] of Object.entries(b)) {
      const completa = x.pv === x.maxPv;
      expect([id, x.tono]).toEqual([id, completa ? "completa" : "herida"]);
      expect([id, x.color]).toEqual([id, completa ? VERDE : ROJO]);
    }
    expect(b[herido]).toMatchObject({ pv: pvHerido, maxPv: maxHerido, tono: "herida" });
    expect(b[goliath]).toMatchObject({ pv: casi, tono: "herida" });
    expect(b.B1).toMatchObject({ tono: "completa" });
    await page.mouse.move(2, 2);
    await evidencia(page, "tablero-verde-y-rojo");
    // Ventana de la unidad: mismo criterio; la cifra y la longitud dicen cuánta queda (no depende del color).
    await senalar(page, [9, 7]);
    const entera = page.locator('.panel-unidad[data-unidad="B1"] .pu-barra--pv');
    await expect(entera).toHaveAttribute("data-tono", "completa");
    await expect(entera).toHaveClass(/pu-barra--completa/);
    await expect(entera.locator(".pu-barra-relleno")).toHaveCSS(
      "background-color",
      "rgb(85, 209, 106)",
    );
    await evidencia(page, "ventana-vida-completa");
    await senalar(page, [10, 6]);
    const herida = page.locator(`.panel-unidad[data-unidad="${herido}"] .pu-barra--pv`);
    await expect(herida).toHaveAttribute("data-tono", "herida");
    await expect(herida.locator(".pu-barra-relleno")).toHaveCSS(
      "background-color",
      "rgb(226, 83, 63)",
    );
    // La cifra usa la escala de PV de la unidad (DEC-096: VIT × 30 con v2), la misma que la barra.
    await expect(herida.locator(".pu-barra-texto")).toContainText(`${pvHerido}/${maxHerido}`);
    const pista = await herida.locator(".pu-barra-pista").boundingBox();
    const relleno = await herida.locator(".pu-barra-relleno").boundingBox();
    expect((relleno?.width ?? 0) / (pista?.width ?? 1)).toBeCloseTo(pvHerido / maxHerido, 1);
    await evidencia(page, "ventana-vida-herida");
    // Al perder vida en la partida, la barra pasa a roja: un golpe a B1.
    await page.getByTestId(`accion-${DAGA}`).click();
    await pulsarCasilla(page, [9, 7]);
    await listo(page);
    const tras = (await barras(page)).B1;
    expect(tras === undefined || (tras.tono === "herida" && tras.color === ROJO)).toBe(true);
  });

  test("TC-974 cada arma o hechizo enseña su daño (físico o mágico) contra el objetivo señalado o, sin él, de referencia; ya no dice «fuerza»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const { e, asesino, mago, herido } = duelo();
    const ref = previsto(e, asesino, DAGA, "B1").objetivo;
    if (!ref) throw new Error("sin previsión");
    await abrir(page, e);
    const menu = page.getByTestId("panel-acciones");
    expect(await menu.innerText()).not.toMatch(/fuerza \d/i);
    // Sin objetivo señalado: daño de referencia contra el enemigo más cercano.
    const dano = page.getByTestId(`accion-dano-${DAGA}`);
    await expect(dano).toBeVisible();
    await expect(dano).toHaveAttribute("data-tipo", "fisico");
    await expect(dano).toHaveAttribute("data-referencia", "true");
    await expect(dano.locator("strong")).toHaveText(cifra(ref));
    await expect(dano.locator('[data-icono="ui.attr.fue"]')).toHaveCount(1);
    await expect(dano).toContainText("vs Acechador");
    await expect(dano).toHaveAttribute(
      "title",
      /^Daño físico de Daga envenenadora contra Acechador/,
    );
    await evidencia(page, "menu-dano-de-referencia");
    // Con un objetivo señalado, el daño es contra él.
    await senalar(page, [10, 6]);
    await expect(dano).toHaveAttribute("data-referencia", "false");
    await expect(dano).toHaveAttribute("data-contra", herido);
    // La ventana de la unidad señalada (un rival) da el daño de SUS armas contra tu unidad activa.
    const rival = page.locator(`.panel-unidad[data-unidad="${herido}"]`);
    await expect(rival.getByTestId("pu-arma-dano").first()).toHaveAttribute("data-contra", asesino);
    expect(await rival.innerText()).not.toMatch(/fuerza \d/i);
    await evidencia(page, "menu-dano-contra-el-senalado");
    // Un hechizo que daña lleva el icono de daño mágico.
    await page.mouse.move(2, 2);
    await page.getByTestId("accion-terminar").click();
    await listo(page);
    await expect(page.getByTestId("unidad-activa")).toHaveAttribute("data-unidad", mago);
    const proyectil = page.getByTestId("accion-dano-spell.magic_missile");
    await expect(proyectil).toHaveAttribute("data-tipo", "magico");
    await expect(proyectil.locator('[data-icono="ui.attr.am"]')).toHaveCount(1);
    await expect(proyectil.locator("strong")).toHaveText(/^\d+(–\d+)?$/);
    // …y su pronóstico SÍ enseña el acierto, porque el hechizo puede fallar.
    await page.getByTestId("accion-spell.magic_missile").click();
    await senalar(page, [10, 6]);
    await expect(page.getByTestId("pronostico-acierto")).toHaveText(
      "El hechizo puede fallar (10 %)",
    );
    await expect(page.getByTestId("cc-bocadillo-cifra")).toHaveAttribute("data-tipo", "magico");
    // Nada es seguro si puede fallar: sin tramo sólido ni calavera segura (también con el daño sin tiradas de v2: la
    // cifra es fija, pero el hechizo puede no salir).
    const barra = page.locator(`[data-testid="prevision-barra"][data-unidad="${herido}"]`);
    await expect(barra).toHaveAttribute("data-seguro", "0");
    await expect(barra).not.toHaveAttribute("data-letal", "seguro");
    await evidencia(page, "hechizo-magico-con-fallo");
  });
});

/** Goliath activo junto a B1; el Mago se activa antes del impacto del hacha (UT 9). */
function carga(): { e: Escenario; goliath: string; mago: string } {
  const e = escenario();
  const [mago, asesino, goliath] = [e.id("unit.mage"), e.id("unit.assassin"), e.id("unit.goliath")];
  e.mover(mago, [9, 6]).mover(goliath, [10, 6]).mover("B1", [11, 6]).mover(asesino, [12, 3]);
  e.activarEn(goliath, 1).activarEn(mago, 4).activarEn(asesino, 40);
  apartar(e, ["B1"]);
  return { e, goliath, mago };
}

test.describe("P-11 ataque preparado: cargando, impacto y fallo", () => {
  test("TC-975 la previsión de un ataque preparado dice en qué UT llegará el daño y, mientras carga, la unidad y su objetivo quedan marcados y enlazados con su banda", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const { e, goliath } = carga();
    const p = previsto({ ...e, state: e.listo().state }, goliath, "weapon.axe", "B1");
    const ut = p.preparado?.ut;
    expect(ut).toBe(9);
    await abrir(page, e);
    await page.getByTestId("accion-weapon.axe").click();
    await senalar(page, [11, 6]);
    // D-6: el daño llegará en la UT de impacto, no ahora.
    const barra = page.locator('[data-testid="prevision-barra"][data-unidad="B1"]');
    await expect(barra).toHaveAttribute("data-diferido", String(ut));
    await expect(barra.getByTestId("prevision-diferido")).toHaveText(`UT ${ut}`);
    await expect(page.getByTestId("pronostico-preparado")).toContainText(
      `No golpea ahora: impacta en la UT ${ut} (dentro de 8 UT) si sigue a tu alcance.`,
    );
    await expect(page.getByTestId("pronostico-dano")).toHaveText(
      // Ola 3.1: si el golpe pasa de la vida que le queda, se recorta y el entero va entre paréntesis.
      SIN_AZAR ? /^Al impactar: quita \d+ PV( \(de \d+\))?$/ : /^Al impactar: quita (entre )?\d+/,
    );
    if (SIN_AZAR) {
      // DEC-096 (D-2): el ataque preparado es crítico y el bocadillo dice por qué; el tablero marca al objetivo.
      await expect(page.getByTestId("pronostico-critico")).toHaveText("Crítico: ataque preparado");
      await expect(page.getByTestId("pronostico-frase")).toContainText(
        /^Crítico: ataque preparado · Hacha \d/,
      );
      const marca = page.locator('[data-testid="cc-critico"][data-unidad="B1"]');
      await expect(marca).toBeVisible();
      await expect(marca).toHaveAttribute("data-causa", "preparado");
      await expect(marca).toHaveAttribute("title", "Crítico: ataque preparado");
      await expect(barra).toHaveAttribute("data-posible", "0");
    }
    await expect(
      page.locator('.panel-unidad[data-unidad="B1"]').getByTestId("pu-prevision"),
    ).toHaveText(new RegExp(`^UT ${ut}: pierde \\d+(–\\d+)? PV$`));
    await dentroDeLaVentana(page, page.getByTestId("cc-bocadillo"));
    await evidencia(page, "prevision-diferida");
    // Confirma: empieza a cargar. Le toca al Mago; el Goliath sigue cargando.
    await pulsarCasilla(page, [11, 6]);
    await listo(page);
    await page.mouse.move(2, 2);
    expect(await cargas(page)).toEqual([
      expect.objectContaining({
        attackerId: goliath,
        targetId: "B1",
        actionId: "weapon.axe",
        ut,
        celdas: [[11, 6]],
      }),
    ]);
    // Su banda en la línea de tiempo llega hasta el impacto; al señalarla se señala a quien carga en el tablero.
    const banda = page.locator(`[data-testid="tl-banda"][data-unidad="${goliath}"]`);
    await expect(banda).toBeVisible();
    await expect(banda).toHaveAttribute("data-impacto", String(ut));
    await expect(banda).toHaveAttribute("data-objetivo", "B1");
    // (La banda es estrecha y las fichas la pisan en parte: el evento va directo a ella.)
    await banda.dispatchEvent("mouseover");
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-hover", goliath);
    await evidencia(page, "cargando-enlazado-con-su-banda");
    await banda.dispatchEvent("mouseout");
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-hover", "");
    // Registro: el primer momento.
    await page.getByTestId("cc-registro-desplegar").click();
    expect(await lineasDelRegistro(page)).toContain(
      `Goliath (Defensor) prepara Hacha contra Acechador: impactará en la UT ${ut}`,
    );
    await evidencia(page, "registro-empieza-a-cargar");
  });

  test("TC-976 al resolverse con impacto, el ataque preparado tiene animación propia (rótulo «¡Hacha impacta!») y queda en el registro", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e, goliath } = carga();
    await abrir(page, e, 2);
    await page.getByTestId("accion-weapon.axe").click();
    await pulsarCasilla(page, [11, 6]);
    // Momento 1: empieza a cargar (rótulo con la UT de impacto).
    const inicio = await esperarRotulo(page, "carga");
    expect(inicio).toMatchObject({
      unitId: goliath,
      texto: "Carga Hacha…",
      detalle: "impacta en la UT 9",
    });
    await evidencia(page, "empieza-a-cargar");
    await listo(page);
    await page.mouse.move(2, 2);
    expect(await cargas(page)).toHaveLength(1);
    await evidencia(page, "cargando");
    // Momento 2: al terminar el Mago llega la UT 9 y el hacha descarga.
    const antes = (await rotulos(page)).length;
    await page.getByTestId("accion-terminar").click();
    const impacto = await esperarRotulo(page, "preparado-impacta", antes);
    expect(impacto).toMatchObject({ unitId: "B1", texto: "¡Hacha impacta!" });
    await evidencia(page, "impacto");
    if (SIN_AZAR) {
      // DEC-096: el número flotante del impacto es crítico y dice su causa, igual que el registro.
      await expect
        .poll(async () => (await golpes(page)).find((x) => x.unitId === "B1"), CARGA)
        .toMatchObject({ kind: "critico", sub: "crítico · ataque preparado" });
    }
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    expect(await cargas(page)).toEqual([]);
    expect((await rotulos(page)).some((r) => r.tipo === "preparado-falla")).toBe(false);
    await page.getByTestId("cc-registro-desplegar").click();
    const lineas = await lineasDelRegistro(page);
    expect(lineas.some((l) => /^Goliath \(Defensor\) prepara Hacha contra Acechador/.test(l))).toBe(
      true,
    );
    expect(
      lineas.some((l) =>
        (SIN_AZAR
          ? /^Goliath \(Defensor\) descarga su ataque preparado sobre Acechador con Hacha: \d+ PV de daño ¡crítico!/
          : /^Goliath \(Defensor\) descarga su ataque preparado sobre Acechador con Hacha: \d+ PV de daño/
        ).test(l),
      ),
    ).toBe(true);
    await evidencia(page, "registro-impacto");
  });

  test("TC-977 [alternativo] si el ataque preparado no golpea, se ve y se dice POR QUÉ: «cayó antes del impacto» y «ya no está a su alcance»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const e = escenario();
    const [mago, asesino, goliath] = [
      e.id("unit.mage"),
      e.id("unit.assassin"),
      e.id("unit.goliath"),
    ];
    e.mover(asesino, [9, 6]).mover("B1", [10, 6]).mover(goliath, [11, 6]).mover(mago, [12, 5]);
    // DEC-127 (ola 7): el Asesino tiene un punto menos de FUE y su daga ya no derriba a B1 desde 40 PV; B1 se deja
    // en lo que quita la daga (sin azar, una sola cifra) para que caiga antes del impacto del Goliath.
    const golpe = previsto(e, asesino, DAGA, "B1").objetivo?.min ?? 40;
    e.dejarEnPv("B1", Math.min(40, golpe));
    e.activarEn(asesino, 1).activarEn(mago, 30).activarEn(goliath, 31);
    apartar(e, ["B1"]);
    // El Goliath carga contra B1 (lo va a derribar antes el Asesino) y hay otra carga contra un rival que está lejos.
    e.preparar(goliath, "B1", "weapon.axe", 6).preparar(mago, "B2", "weapon.axe", 7);
    await abrir(page, e, 2);
    expect((await cargas(page)).map((c) => [c.attackerId, c.targetId])).toEqual([
      [goliath, "B1"],
      [mago, "B2"],
    ]);
    await evidencia(page, "dos-cargas-en-curso");
    await page.getByTestId(`accion-${DAGA}`).click();
    const antes = (await rotulos(page)).length;
    await pulsarCasilla(page, [10, 6]);
    const falla = await esperarRotulo(page, "preparado-falla", antes);
    expect(falla).toMatchObject({
      unitId: goliath,
      texto: "Hacha no golpea",
      detalle: "Acechador cayó antes del impacto",
    });
    await evidencia(page, "falla-el-objetivo-cayo-antes");
    await expect
      .poll(
        async () => (await rotulos(page)).filter((r) => r.tipo === "preparado-falla").length,
        CARGA,
      )
      .toBe(2);
    await evidencia(page, "falla-fuera-de-alcance");
    const segunda = (await rotulos(page)).filter((r) => r.tipo === "preparado-falla")[1];
    expect(segunda).toMatchObject({
      unitId: mago,
      texto: "Hacha no golpea",
      detalle: "Hostigador ya no está a su alcance",
    });
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    // Ningún golpe preparado llegó a darse, y ya no queda nadie cargando.
    expect((await rotulos(page)).some((r) => r.tipo === "preparado-impacta")).toBe(false);
    expect(await cargas(page)).toEqual([]);
    await listo(page);
    await page.getByTestId("cc-registro-desplegar").click();
    const lineas = await lineasDelRegistro(page);
    expect(lineas).toContain(
      "El ataque preparado de Goliath (Defensor) (Hacha) no golpea: Acechador cayó antes del impacto",
    );
    expect(lineas).toContain(
      "El ataque preparado de Mago (Hacha) no golpea: Hostigador ya no está a su alcance",
    );
    await evidencia(page, "registro-fallos-con-motivo");
  });
});

test.describe("A-08 los estados se ven al aplicarse y al perderse", () => {
  /** Asesino junto a B1 y Mago a tiro; se consumen tiradas hasta que el golpe no derriba a B1 y el hechizo sale. */
  function conEstadoEnVivo(): { e: Escenario; asesino: string; mago: string } {
    for (let n = 0; n < 40; n++) {
      const e = escenario();
      const [mago, asesino, goliath] = [
        e.id("unit.mage"),
        e.id("unit.assassin"),
        e.id("unit.goliath"),
      ];
      e.mover(asesino, [9, 6]).mover("B1", [10, 6]).mover(mago, [12, 6]).mover(goliath, [12, 3]);
      e.activarEn(asesino, 1).activarEn(mago, 4).activarEn(goliath, 40);
      apartar(e, ["B1"]);
      e.tiradas(n);
      const s = e.listo().state;
      const golpe = step(
        s,
        { type: "Attack", unitId: asesino, actionId: DAGA, target: [10, 6] },
        e.catalog,
      );
      if (!golpe.ok || !golpe.events.some((x) => x.type === "StateApplied")) continue;
      const hechizo = step(
        golpe.state,
        { type: "Cast", unitId: mago, spellId: "spell.magic_missile", target: [10, 6] },
        e.catalog,
      );
      if (hechizo.ok && hechizo.events.some((x) => x.type === "SpellCast"))
        return { e, asesino, mago };
    }
    throw new Error("ninguna tirada deja a B1 en pie con el estado y el hechizo lanzado");
  }

  test("TC-978 al aplicarse un estado se ve (rótulo, icono junto a la mini) y el registro lo nombra con su efecto; un hechizo lanzado dice sobre quién", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e, mago } = conEstadoEnVivo();
    await abrir(page, e, 2);
    await page.getByTestId(`accion-${DAGA}`).click();
    await senalar(page, [10, 6]);
    // El pronóstico ya avisa del estado que aplica.
    await expect(page.getByTestId("pronostico-estados")).toContainText("Aplica Envenenado");
    await pulsarCasilla(page, [10, 6]);
    const aplicado = await esperarRotulo(page, "estado-aplicado");
    expect(aplicado).toMatchObject({
      unitId: "B1",
      texto: "Envenenado",
      stateId: "state.poisoned",
    });
    await evidencia(page, "estado-aplicado-rotulo");
    await listo(page);
    await page.mouse.move(2, 2);
    // Tras la animación, su icono queda junto a la mini.
    await expect(
      page.locator('[data-testid="cc-estados"][data-unidad="B1"] [data-estado="state.poisoned"]'),
    ).toBeVisible();
    await evidencia(page, "estado-junto-a-la-mini");
    // El Mago lanza su hechizo: rótulo «Proyectil mágico → Acechador».
    await expect(page.getByTestId("unidad-activa")).toHaveAttribute("data-unidad", mago);
    await page.getByTestId("accion-spell.magic_missile").click();
    if (SIN_AZAR) {
      // DEC-096 (D-2): el objetivo envenenado recibe crítico. El tablero lo marca al elegir el hechizo y el
      // bocadillo dice por qué.
      const marca = page.locator('[data-testid="cc-critico"][data-unidad="B1"]');
      await expect(marca).toBeVisible();
      await expect(marca).toHaveAttribute("data-causa", "estado");
      await senalar(page, [10, 6]);
      await expect(page.getByTestId("pronostico-critico")).toHaveText(
        "Crítico: el objetivo está Envenenado",
      );
      await expect(page.getByTestId("pronostico")).toHaveAttribute("data-critico-por", "estado");
      await dentroDeLaVentana(page, page.getByTestId("cc-bocadillo"));
      await evidencia(page, "critico-por-estado-en-el-bocadillo");
    }
    const antes = (await rotulos(page)).length;
    const golpesAntes = (await golpes(page)).length;
    await pulsarCasilla(page, [10, 6]);
    const lanzado = await esperarRotulo(page, "hechizo", antes);
    expect(lanzado).toMatchObject({ unitId: mago, texto: "Proyectil mágico → Acechador" });
    await evidencia(page, "hechizo-lanzado-rotulo");
    if (SIN_AZAR) {
      // El número flotante del golpe distingue el crítico y su causa.
      await expect
        .poll(
          async () => (await golpes(page)).slice(golpesAntes).find((x) => x.unitId === "B1"),
          CARGA,
        )
        .toMatchObject({ kind: "critico", sub: "crítico · estado alterado" });
    }
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    await listo(page);
    await page.getByTestId("cc-registro-desplegar").click();
    const lineas = await lineasDelRegistro(page);
    expect(lineas).toContain(
      "Acechador sufre Envenenado (pierde el 10 % de su vida cada 10 UT; 30 UT)",
    );
    expect(
      lineas.some((l) => /^Mago lanza Proyectil mágico sobre Acechador \(−100 PM\)/.test(l)),
    ).toBe(true);
    const estado = page.locator('[data-testid="registro-linea"][data-categoria="estado"]').first();
    await expect(estado).toHaveAttribute("data-icono", "ui.recurso.afliccion");
    await evidencia(page, "registro-nombra-el-estado");
  });

  /** El Mago lleva «Marchito» (termina en la UT 2) y «Veneno fuerte» (actúa en la UT 2); el Asesino juega antes. */
  function conEstadosQueVencen(): { e: Escenario; mago: string } {
    const e = escenario();
    const [mago, asesino, goliath] = [
      e.id("unit.mage"),
      e.id("unit.assassin"),
      e.id("unit.goliath"),
    ];
    e.mover(asesino, [9, 6]).mover(mago, [10, 6]).mover(goliath, [12, 3]);
    e.activarEn(asesino, 1).activarEn(mago, 5).activarEn(goliath, 40);
    apartar(e);
    e.estado(mago, "state.senda_marchito", 2).estado(mago, "state.senda_veneno_fuerte", 20, 2);
    return { e, mago };
  }

  test("TC-979 un estado que actúa y que expira se ve (número, «Fin de Marchito») y el registro dice cuál fue", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e, mago } = conEstadosQueVencen();
    await abrir(page, e, 2);
    const iconos = page.locator(`[data-testid="cc-estados"][data-unidad="${mago}"]`);
    await expect(iconos.locator('[data-estado="state.senda_marchito"]')).toBeVisible();
    await expect(iconos.locator('[data-estado="state.senda_veneno_fuerte"]')).toBeVisible();
    await evidencia(page, "con-marchito-y-veneno");
    await page.getByTestId("accion-terminar").click();
    const fin = await esperarRotulo(page, "estado-perdido");
    expect(fin).toMatchObject({
      unitId: mago,
      texto: "Fin de Marchito",
      stateId: "state.senda_marchito",
    });
    await evidencia(page, "estado-expira-rotulo");
    await listo(page);
    await page.mouse.move(2, 2);
    // Marchito ya no está; el veneno sigue y le ha quitado vida (barra roja).
    await expect(iconos.locator('[data-estado="state.senda_marchito"]')).toHaveCount(0);
    await expect(iconos.locator('[data-estado="state.senda_veneno_fuerte"]')).toBeVisible();
    const b = (await barras(page))[mago];
    expect(b?.tono).toBe("herida");
    await page.getByTestId("cc-registro-desplegar").click();
    const lineas = await lineasDelRegistro(page);
    expect(lineas).toContain(`Mago pierde ${(b?.maxPv ?? 0) - (b?.pv ?? 0)} PV por Veneno fuerte`);
    expect(lineas).toContain("Mago se libra de Marchito");
    expect(lineas.join("\n")).not.toMatch(/un estado alterado/);
    await evidencia(page, "registro-veneno-y-fin-de-marchito");
  });

  test("TC-979 [alternativo] sin animaciones no hay rótulos pero el registro lo cuenta igual; con movimiento reducido los rótulos salen sin desplazarse", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    // Sin animaciones (anim=0): nada que esperar; el registro nombra el estado igualmente.
    const a = conEstadosQueVencen();
    await abrir(page, a.e, 0);
    await page.getByTestId("accion-terminar").click();
    await listo(page);
    expect(await rotulos(page)).toEqual([]);
    await page.getByTestId("cc-registro-desplegar").click();
    expect(await lineasDelRegistro(page)).toContain("Mago se libra de Marchito");
    await evidencia(page, "alt-sin-animaciones-el-registro-lo-cuenta");
    // Con `prefers-reduced-motion` y animaciones: el rótulo se enseña (sin subir ni sacudir) y la partida sigue.
    const ctx = await page
      .context()
      .browser()
      ?.newContext({
        reducedMotion: "reduce",
        viewport: { width: 1280, height: 720 },
        baseURL: test.info().project.use.baseURL ?? "",
      });
    if (!ctx) throw new Error("sin navegador");
    const p2 = await ctx.newPage();
    const b = conEstadosQueVencen();
    await abrir(p2, b.e, 2);
    await p2.getByTestId("accion-terminar").click();
    const fin = await esperarRotulo(p2, "estado-perdido");
    expect(fin.texto).toBe("Fin de Marchito");
    await evidencia(p2, "alt-movimiento-reducido-rotulo");
    await listo(p2);
    await ctx.close();
  });
});
