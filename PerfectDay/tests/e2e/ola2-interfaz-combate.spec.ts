// Ola 2: la interfaz de combate de la ola 1 sobre el núcleo del daño v2 (DEC-095, DEC-096; ESP-013). TC-1004: el
// crítico por apoyo se ve antes de golpear (marca en el tablero al elegir el arma y «Crítico: te apoya …» en el
// bocadillo) y al golpear (número flotante con su causa y registro). TC-1005: las barras de vida de la compañía en
// la cabecera de La Senda son verdes solo con la vida completa. A 1280×720. Evidencias en
// tests/evidence/<fecha>/EXP-OLA2/<TC>/ y copia en okf/arte/exp-arte/o2-<TC>-NN-*.png (PD_CAPTURAS cambia la carpeta).
import { test as base, expect, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rulesetById } from "../../packages/content/src/index";
import type { Cell } from "../../packages/rules-core/src/index";
import { unitMaxPv } from "../../packages/senda/src/index";
import { cifraRecortada, textoImporte } from "../../apps/client/src/game/prevision";
import { escenario, previsto } from "./combate-fixtures";
import { FECHA, tcDe } from "./evidence";
import { continuar, herida, inyectar, inyectarBatalla, nueva, sendaCtx } from "./senda-fixtures";

const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");
const REGLAS = rulesetById();
/** DEC-096: crítico condicional y daño sin tiradas (reglas v2). */
const V2 = REGLAS.piezas.d1 && REGLAS.piezas.d2;
const PREFIJO = process.env.PD_CAPTURAS_PREFIJO ?? (V2 ? "o2-" : "o2v1-");

const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, V2 ? "EXP-OLA2" : "EXP-OLA2-v1", tc);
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

test.use({ viewport: { width: 1280, height: 720 } });

interface Golpe {
  readonly unitId: string;
  readonly kind: string;
  readonly text: string;
  readonly sub?: string;
}
interface Ganchos {
  __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
  __pdGolpes?: () => readonly Golpe[];
}
const golpes = (page: Page) =>
  page.evaluate(() => [...((window as unknown as Ganchos).__pdGolpes?.() ?? [])]);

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

const DAGA = "weapon.poisoned_knife";

test.describe("Ola 2: crítico condicional en la pantalla de combate (DEC-096)", () => {
  test("TC-1004 crítico por apoyo: marca en el tablero al elegir el arma, «Crítico: te apoya …» en el bocadillo y número flotante con su causa", async ({
    page,
    evidencia,
  }) => {
    test.skip(!V2, "solo con el crítico condicional de las reglas v2");
    test.setTimeout(150_000);
    // El Asesino, con el Mago al lado (su apoyo ofensivo «Fuego mágico» le cubre), junto a B1; B2 queda lejos.
    const e = escenario();
    const [mago, asesino, goliath] = [
      e.id("unit.mage"),
      e.id("unit.assassin"),
      e.id("unit.goliath"),
    ];
    e.mover(asesino, [9, 6]).mover(mago, [9, 5]).mover("B1", [10, 6]).mover(goliath, [12, 3]);
    e.mover("B2", [13, 9]);
    e.activarEn(asesino, 1).activarEn(mago, 30).activarEn(goliath, 31);
    e.activarEn("B1", 50).activarEn("B2", 51);
    const g = previsto(e, asesino, DAGA, "B1").objetivo;
    if (!g) throw new Error("sin previsión");
    expect(g.criticoPor).toEqual(["apoyo"]);
    expect(g.min).toBe(g.max);
    const apoya = e.state.units[mago]?.name ?? "";

    await inyectarBatalla(page, e.listo());
    await page.goto("/?modo=senda&anim=2&ia=40");
    await page.getByTestId("senda-continuar").click();
    await listo(page);
    await page.mouse.move(2, 2);
    // Sin arma elegida no hay marcas.
    await expect(page.getByTestId("cc-critico")).toHaveCount(0);
    await page.getByTestId(`accion-${DAGA}`).click();
    // Al elegir el arma, el tablero marca al objetivo que recibiría crítico, con su causa.
    const marca = page.locator('[data-testid="cc-critico"][data-unidad="B1"]');
    await expect(marca).toBeVisible();
    await expect(marca).toHaveAttribute("data-causa", "apoyo");
    await expect(marca).toHaveAttribute("title", `Crítico: te apoya ${apoya}`);
    await expect(page.getByTestId("cc-critico")).toHaveCount(1);
    const caja = await marca.boundingBox();
    expect(caja?.width ?? 0).toBeGreaterThan(20);
    expect(caja?.height ?? 0).toBeGreaterThanOrEqual(14);
    await evidencia(page, "marca-de-critico-al-elegir-el-arma");
    // Al señalarlo, el bocadillo dice por qué, dentro de su frase.
    await senalar(page, [10, 6]);
    await expect(page.getByTestId("pronostico-critico")).toHaveText(`Crítico: te apoya ${apoya}`);
    await expect(page.getByTestId("pronostico")).toHaveAttribute("data-critico-por", "apoyo");
    const frase = (await page.getByTestId("pronostico-frase").textContent()) ?? "";
    expect(frase).toMatch(
      new RegExp(`^Crítico: te apoya ${apoya} · Daga envenenadora 3 \\+ tu Fuerza \\d+`),
    );
    // Quien apoya no se repite como causa aparte, y la frase sigue siendo corta.
    expect(frase).not.toMatch(/apoyo de/);
    expect(frase.split(";").length).toBeLessThanOrEqual(2);
    // Ola 3.1: el daño se recorta a la vida que le queda («Quita 60 PV (de 135)»).
    await expect(page.getByTestId("pronostico-dano")).toHaveText(textoImporte(g));
    await expect(page.getByTestId("cc-bocadillo-cifra")).toContainText(cifraRecortada(g));
    await expect(page.getByTestId("pronostico-acierto")).toHaveCount(0);
    expect(await page.getByTestId("cc-bocadillo").innerText()).not.toMatch(
      /Acierto|100 %|entre \d|lo normal/,
    );
    const barra = page.locator('[data-testid="prevision-barra"][data-unidad="B1"]');
    await expect(barra).toHaveAttribute("data-posible", "0");
    await evidencia(page, "bocadillo-critico-por-apoyo");
    // Al golpear, el número flotante es el de crítico y dice su causa; el registro, igual.
    await page.mouse.down();
    await page.mouse.up();
    await expect
      .poll(async () => (await golpes(page)).find((x) => x.unitId === "B1"), {
        timeout: 30_000,
        intervals: [50],
      })
      .toMatchObject({ kind: "critico", text: `¡${g.min}!`, sub: "crítico · con apoyo" });
    await evidencia(page, "numero-flotante-critico-con-su-causa");
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    await listo(page);
    await page.getByTestId("cc-registro-desplegar").click();
    const registro = await page.getByTestId("registro-linea").allInnerTexts();
    expect(registro.some((l) => /¡crítico!/.test(l) && /golpe con apoyo/.test(l))).toBe(true);
    await evidencia(page, "registro-critico-con-su-causa");
  });

  test("TC-1005 las barras de vida de la compañía en la cabecera de La Senda son verdes solo con la vida completa y rojas en cuanto falta algo", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const ctx = sendaCtx();
    // Una unidad entera, otra a la que le falta un punto y el resto a un tercio.
    const base0 = herida(nueva());
    const [u1, u2] = base0.compania;
    if (!u1 || !u2) throw new Error("compañía corta");
    const max1 = unitMaxPv(ctx, base0, u1.key);
    const max2 = unitMaxPv(ctx, base0, u2.key);
    const run = {
      ...base0,
      compania: base0.compania.map((u) =>
        u.key === u1.key ? { ...u, pv: max1 } : u.key === u2.key ? { ...u, pv: max2 - 1 } : u,
      ),
    };
    await inyectar(page, run);
    await continuar(page);
    const VERDE = "rgb(85, 209, 106)";
    const ROJO = "rgb(226, 83, 63)";
    for (const u of run.compania) {
      const max = unitMaxPv(ctx, run, u.key);
      const barra = page.getByTestId(`senda-unidad-${u.key}`).locator(".senda-resumen-pv");
      await expect(barra).toHaveCount(1);
      await expect(barra).toHaveAttribute("data-tono", u.pv >= max ? "completa" : "herida");
      const fondo = await barra.evaluate((el) => getComputedStyle(el).backgroundImage);
      expect([u.key, fondo.includes(u.pv >= max ? VERDE : ROJO)]).toEqual([u.key, true]);
      expect([u.key, fondo.includes(u.pv >= max ? ROJO : VERDE)]).toEqual([u.key, false]);
    }
    await expect(
      page.getByTestId(`senda-unidad-${u2.key}`).locator(".senda-resumen-pv"),
    ).toHaveAttribute("data-tono", "herida");
    await evidencia(page, "cabecera-barras-verde-y-rojas");
  });
});
