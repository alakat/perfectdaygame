// F3 carril C (T3.4): mejoras de la pantalla de partida con LocalConnection (sin servidor):
// barra de coste en UT (HU-034), ficha de unidad (HU-035) y registro de combate no bloqueante (HU-037).
import { rulesetById } from "../../packages/content/src/index";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { cerrarAjustes, iaPorMi } from "./ajustes";
import { lineaDe } from "./registro"; // P-08

type Cell = readonly [number, number];

declare global {
  interface Window {
    __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
  }
}

const tablero = (page: Page) => page.getByTestId("tablero");
const barra = (page: Page) => page.getByTestId("barra-ut");
const ficha = (page: Page) => page.getByTestId("ficha");

async function esperarMiTurno(page: Page, timeout = 20_000): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", { timeout });
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", { timeout });
}

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(([x, y]) => {
    const t = window.__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
  await page.mouse.click(p.x, p.y);
}

async function celdas(page: Page, attr: "mover" | "objetivo"): Promise<Cell[]> {
  return JSON.parse(
    (await tablero(page).getAttribute(`data-resaltados-${attr}`)) ?? "[]",
  ) as Cell[];
}

const botonesArma = (page: Page): Locator => page.locator('[data-testid^="accion-weapon."]');

const num = async (l: Locator, attr: string) => Number(await l.getAttribute(attr));

test.describe("F3 partida: barra de coste, ficha y registro", () => {
  test("TC-168 [cliente] la barra de coste previsualiza mover y atacar y coincide con la próxima activación", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/?modo=practica&semilla=7&ia=30&anim=0");
    for (let turno = 0; turno < 40; turno++) {
      await esperarMiTurno(page);
      const id = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
      // Mover: previsualización al señalar el botón y coste aplicado al moverse.
      await page.getByTestId("accion-mover").click();
      const destinos = await celdas(page, "mover");
      if (destinos.length > 0) {
        await page.getByTestId("accion-mover").hover();
        await expect(barra(page)).toHaveAttribute("data-previsto", /^\d+$/);
        const previstoMover = await num(barra(page), "data-previsto");
        if (turno === 0) await evidencia(page, "previsualizar-mover");
        await clicCelda(page, destinos[0] as Cell);
        await expect(tablero(page)).toHaveAttribute("data-animando", "false");
        await expect(barra(page)).toHaveAttribute("data-gastado", String(previstoMover));
      }
      // Atacar: el arma con objetivo previsualiza el coste que cierra la activación.
      const armas = botonesArma(page);
      for (let k = 0; k < (await armas.count()); k++) {
        const b = armas.nth(k);
        await b.click();
        const objetivos = await celdas(page, "objetivo");
        if (objetivos.length === 0) {
          await b.click();
          continue;
        }
        await b.hover();
        await expect(page.getByTestId("barra-ut-previsto")).toBeVisible();
        const inicio = await num(barra(page), "data-inicio");
        const gastado = await num(barra(page), "data-gastado");
        const previsto = await num(barra(page), "data-previsto");
        expect(previsto).toBeGreaterThan(0);
        await evidencia(page, "previsualizar-ataque");
        await clicCelda(page, objetivos[0] as Cell);
        await expect(
          lineaDe(page, id, `termina su activación · próxima en UT ${inicio + gastado + previsto}`),
        ).not.toHaveCount(0);
        await evidencia(page, "coste-aplicado");
        return;
      }
      await page.getByTestId("accion-esperar").click();
    }
    throw new Error("ninguna unidad propia llegó a tener objetivo");
  });

  test("TC-169 [cliente] sin acción solo se muestra lo gastado y un ataque imposible no se previsualiza", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=practica&semilla=7&ia=30&anim=0");
    await esperarMiTurno(page);
    await expect(barra(page)).toHaveAttribute("data-gastado", "0");
    await expect(barra(page)).toHaveAttribute("data-previsto", "");
    await expect(page.getByTestId("barra-ut-previsto")).toHaveCount(0);
    await evidencia(page, "sin-accion");
    // Al empezar no hay enemigos al alcance: seleccionar un arma no da previsualización.
    const arma = botonesArma(page).first();
    await arma.click();
    expect(await celdas(page, "objetivo")).toEqual([]);
    await expect(barra(page)).toHaveAttribute("data-previsto", "");
    await expect(page.getByTestId("barra-ut-previsto")).toHaveCount(0);
    await evidencia(page, "ataque-imposible");
  });

  test("TC-170 [cliente] la ficha de la unidad señalada muestra base, efectivo con apoyos, PV enteros y acciones", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=practica&semilla=7&ia=30&anim=0");
    await esperarMiTurno(page);
    // Sin unidad señalada, la ficha es la de la unidad activa.
    const activa = (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "";
    await page.getByTestId("accion-ficha-completa").click();
    await expect(ficha(page)).toHaveAttribute("data-unidad", activa);
    // El arquero A2 (1,0) está junto al soldado A1 (+2 ATQ) y al lancero A3 (+2 DEF).
    await page.keyboard.press("Escape");
    await clicCelda(page, [1, 0]);
    await page.getByTestId("accion-ficha-completa").click();
    await expect(ficha(page)).toHaveAttribute("data-unidad", "A2");
    const atq = page.getByTestId("ficha-ATQ");
    expect(await num(atq, "data-efectivo")).toBe((await num(atq, "data-base")) + 2);
    const def = page.getByTestId("ficha-DEF");
    expect(await num(def, "data-efectivo")).toBe((await num(def, "data-base")) + 2);
    // P-08: quien apoya se nombra por su nombre (el soldado A1), sin el código de la partida.
    await expect(page.getByTestId("ficha-apoyos")).toContainText("Tormenta de espadas de Soldado");
    await expect(page.getByTestId("ficha-pv")).toHaveText(/^PV \d+\/\d+$/);
    await evidencia(page, "ficha-aliado-con-apoyos");
    // Una unidad rival.
    await page.keyboard.press("Escape");
    await clicCelda(page, [9, 9]);
    await page.getByTestId("accion-ficha-completa").click();
    await expect(ficha(page)).toHaveAttribute("data-unidad", /^B\d$/);
    await expect(ficha(page)).toContainText("bando rojo"); // A-14 (ola 6)
    await evidencia(page, "ficha-rival");
    await page.getByTestId("ficha-cerrar").click();
    await expect(ficha(page)).toHaveAttribute("data-unidad", activa);
  });

  test("TC-171 [cliente] la ficha de una unidad que muere lo indica sin datos obsoletos", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    await page.goto("/?modo=hotseat&semilla=11&ia=0&anim=0");
    await esperarMiTurno(page);
    // Con la semilla 11 gana el bando B: se señala el arquero A2 (1,0), que muere durante la partida.
    await clicCelda(page, [1, 0]);
    await page.getByTestId("accion-ficha-completa").click();
    const id = (await ficha(page).getAttribute("data-unidad")) ?? "";
    expect(id).toBe("A2");
    await expect(ficha(page)).toHaveAttribute("data-estado", "viva");
    await evidencia(page, "ficha-antes");
    // La ficha (popup) sigue abierta: el menú «Ajustes» y «IA juega por mí» se pulsan sin coordenadas.
    await page.getByTestId("ajustes-abrir").dispatchEvent("click");
    await page.getByTestId("ia-por-mi").dispatchEvent("click");
    await cerrarAjustes(page);
    await expect(
      page.getByTestId("ficha-muerta").or(page.getByTestId("fin-partida")).first(),
    ).toBeVisible({
      timeout: 140_000,
    });
    await expect(lineaDe(page, id, " muere")).not.toHaveCount(0);
    await expect(ficha(page)).toHaveAttribute("data-estado", "muerta");
    await expect(page.getByTestId("ficha-atributos")).toHaveCount(0);
    await evidencia(page, "ficha-muerta");
  });

  test("TC-174 [cliente] cada combate aparece en el registro con tiradas, impacto, daño entero y crítico/roce, y en una notificación breve", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/?modo=practica&semilla=7&ia=30&anim=0");
    await esperarMiTurno(page);
    await iaPorMi(page);
    const detalle = page.getByTestId("registro-detalle").filter({ hasText: "impacto ×" });
    await expect(detalle.first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId("notificacion").first()).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await evidencia(page, "registro-y-notificacion");
    const texto = (await page.getByTestId("registro-combate").textContent()) ?? "";
    expect(texto).toMatch(/de daño.*quedan \d+ PV/);
    // DEC-096: con el daño sin tiradas (D-1 y D-2 del conjunto de reglas activo) el detalle empieza en el impacto.
    const piezas = rulesetById().piezas;
    if (piezas.d1 && piezas.d2) {
      expect(texto).toMatch(/impacto ×/);
      expect(texto).not.toMatch(/tiradas \d+ y \d+ de 100/);
      expect(texto).not.toMatch(/roce/);
    } else expect(texto).toMatch(/tiradas \d+ y \d+ de 100 · impacto ×/);
    expect(texto).not.toMatch(/\d,\d+ PV|\d\.\d+ PV/);
  });

  test("TC-175 [cliente] varios combates seguidos quedan en orden y la partida sigue sin cerrar ningún diálogo", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    await page.goto("/?modo=practica&semilla=7&ia=0&anim=0.3");
    await esperarMiTurno(page);
    await iaPorMi(page);
    const combates = page.locator('[data-testid="registro-linea"][data-tono="combate"]');
    await expect.poll(() => combates.count(), { timeout: 120_000 }).toBeGreaterThanOrEqual(6);
    // Ningún modal mientras se juega: solo el diálogo de fin cuando la partida termina.
    if ((await page.getByTestId("fin-partida").count()) === 0)
      await expect(page.getByRole("dialog")).toHaveCount(0);
    await evidencia(page, "combates-seguidos");
    const lineas = await page.getByTestId("registro-linea").allTextContents();
    const ataques = lineas.filter((l) => / ataca a | contraataca a | descarga /.test(l));
    expect(ataques.length).toBeGreaterThanOrEqual(2);
    const reloj = await page.getByTestId("reloj").textContent();
    await expect(page.getByTestId("reloj")).not.toHaveText(reloj ?? "", { timeout: 30_000 });
  });
});
