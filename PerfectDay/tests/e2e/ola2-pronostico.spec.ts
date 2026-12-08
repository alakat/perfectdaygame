// DEC-048 «pronóstico de combate y línea de tiempo predictiva» (Ola 2, carril D).
// Modo práctica local (LocalConnection): el pronóstico se calcula en el cliente con el motor de reglas.
import type { Page } from "@playwright/test";
import { rulesetById } from "../../packages/content/src/index";
import { expect, test } from "./evidence";
import { jugadaIa } from "./ajustes";

type Cell = readonly [number, number];

const tablero = (page: Page) => page.getByTestId("tablero");
const pronostico = (page: Page) => page.getByTestId("pronostico");
const fantasma = (page: Page) => page.getByTestId("pila-fantasma");
const barra = (page: Page) => page.getByTestId("barra-ut");

async function esperarMiTurno(page: Page, timeout = 30_000): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", { timeout });
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", { timeout });
}

async function objetivos(page: Page): Promise<Cell[]> {
  return JSON.parse(
    (await tablero(page).getAttribute("data-resaltados-objetivo")) ?? "[]",
  ) as Cell[];
}

async function enviadas(page: Page): Promise<number> {
  return Number(await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"));
}

async function puntoDe(page: Page, c: Cell): Promise<{ x: number; y: number }> {
  return page.evaluate(
    ([x, y]) => {
      const t = (
        window as unknown as {
          __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
        }
      ).__pdTablero;
      if (!t) throw new Error("tablero no montado");
      return t.cellToClient(x, y);
    },
    [c[0], c[1]] as const,
  );
}

async function senalar(page: Page, c: Cell): Promise<void> {
  const p = await puntoDe(page, c);
  await page.mouse.move(p.x, p.y);
}

const num = async (page: Page, attr: string) => Number(await pronostico(page).getAttribute(attr));

/**
 * Juega con «Jugada de la IA» hasta que, al empezar un turno propio, el arma tiene un enemigo al alcance.
 * Deja el arma seleccionada y devuelve la casilla del objetivo más cercano.
 */
async function buscarObjetivo(page: Page, arma: string): Promise<Cell> {
  for (let i = 0; i < 80; i++) {
    await esperarMiTurno(page);
    const boton = page.getByTestId(`accion-${arma}`);
    if ((await boton.count()) > 0) {
      await boton.click();
      const obj = await objetivos(page);
      if (obj[0]) return obj[0];
      await boton.click(); // deselecciona
    }
    const antes = await enviadas(page);
    await jugadaIa(page);
    await expect.poll(() => enviadas(page)).toBe(antes + 1);
  }
  throw new Error(`ningún objetivo al alcance de ${arma} en 80 jugadas`);
}

function vigilarErrores(page: Page): string[] {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  return errores;
}

test.describe("DEC-048 pronóstico de combate", () => {
  test("TC-383 al elegir un arma y señalar un objetivo, el pronóstico muestra acierto, daño, PV restantes, contraataque y puesto en la línea de tiempo", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    const errores = vigilarErrores(page);
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40&ejercito=soldier,lancer");
    const arma = "weapon.blade";
    const celda = await buscarObjetivo(page, arma);
    // Con el arma elegida ya se pronostica el objetivo más cercano; al señalarlo, el de esa casilla.
    await expect(pronostico(page)).toBeVisible();
    await senalar(page, celda);
    await expect(pronostico(page)).toHaveAttribute("data-casilla", `${celda[0]},${celda[1]}`);
    await expect(pronostico(page)).toHaveAttribute("data-tipo", "arma");
    const acierto = await num(page, "data-acierto");
    const esperado = await num(page, "data-esperado");
    const min = await num(page, "data-min");
    const max = await num(page, "data-max");
    const pv = await num(page, "data-pv");
    const despues = await num(page, "data-pv-despues");
    expect(acierto).toBeGreaterThan(0);
    expect(acierto).toBeLessThanOrEqual(1);
    expect(esperado).toBeGreaterThanOrEqual(min);
    expect(esperado).toBeLessThanOrEqual(max);
    // DEC-096: con tiradas el máximo incluye el crítico; con el daño sin tiradas es una sola cifra.
    const piezas = rulesetById().piezas;
    if (piezas.d1 && piezas.d2) expect(max).toBe(min);
    else expect(max).toBeGreaterThan(min);
    expect(despues).toBeLessThan(pv);
    expect(despues).toBeGreaterThanOrEqual(0);
    // D-8: el acierto de un arma es siempre el 100 % y ya no se enseña; daño y resultado, en una frase cada uno.
    await expect(page.getByTestId("pronostico-acierto")).toHaveCount(0);
    await expect(page.getByTestId("pronostico-dano")).toContainText("PV");
    await expect(page.getByTestId("pronostico-dano")).toHaveText(/^Quita (entre \d+ y )?\d+ PV/);
    await expect(page.getByTestId("pronostico-muerte")).toHaveText(
      /Lo derriba|Puede derribarlo|Lo deja en \d+(–\d+)? PV/,
    );
    const contra = await pronostico(page).getAttribute("data-contraataque");
    if (contra === "true")
      await expect(page.getByTestId("pronostico-contraataque")).toContainText(/responde con/i);
    else await expect(page.getByTestId("pronostico-contraataque")).toHaveCount(0);

    // Línea de tiempo predictiva: la frase, la fila fantasma y la barra de coste dicen lo mismo.
    const ut =
      Number(await barra(page).getAttribute("data-inicio")) +
      Number(await barra(page).getAttribute("data-gastado")) +
      Number(await barra(page).getAttribute("data-previsto"));
    const puesto = await num(page, "data-puesto");
    const de = await num(page, "data-de");
    expect(await num(page, "data-ut")).toBe(ut);
    expect(puesto).toBeGreaterThanOrEqual(1);
    expect(puesto).toBeLessThanOrEqual(de);
    await expect(page.getByTestId("pronostico-linea")).toContainText(
      `actuarás de nuevo en UT ${ut} (puesto ${puesto} de ${de})`,
    );
    await expect(fantasma(page)).toHaveCount(1);
    await expect(fantasma(page)).toHaveAttribute("data-ut", String(ut));
    await expect(fantasma(page)).toHaveAttribute("data-puesto", String(puesto));
    await expect(fantasma(page)).toHaveAttribute(
      "data-unidad",
      (await page.getByTestId("unidad-activa").getAttribute("data-unidad")) ?? "?",
    );
    await evidencia(page, "pronostico-antes-de-confirmar");

    // El pronóstico no envía nada; confirmar con el clic sí, y entonces desaparece.
    const antes = await enviadas(page);
    const p = await puntoDe(page, celda);
    await page.mouse.click(p.x, p.y);
    await expect.poll(() => enviadas(page)).toBe(antes + 1);
    await expect(pronostico(page)).toHaveCount(0);
    await evidencia(page, "tras-confirmar-el-ataque");
    expect(errores).toEqual([]);
  });

  test("TC-384 [alternativo] sin acción o sin objetivo al alcance no hay pronóstico; la fila fantasma sí acompaña a Esperar y Mover", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40&ejercito=soldier,lancer");
    await esperarMiTurno(page);
    await expect(pronostico(page)).toHaveCount(0);
    await expect(page.getByTestId("pronostico-vacio")).toHaveCount(0);
    await expect(fantasma(page)).toHaveCount(0);
    await evidencia(page, "sin-accion-elegida");

    // Arma sin enemigos al alcance (al empezar los ejércitos están lejos).
    const arma = page.locator('[data-testid^="accion-weapon."]').first();
    await arma.click();
    expect(await objetivos(page)).toHaveLength(0);
    await expect(pronostico(page)).toHaveCount(0);
    await expect(page.getByTestId("pronostico-vacio")).toContainText("No hay ningún objetivo");
    await expect(fantasma(page)).toHaveCount(0);
    await evidencia(page, "arma-sin-objetivo");
    await arma.click();
    await expect(page.getByTestId("pronostico-vacio")).toHaveCount(0);

    // Señalar «Esperar» previsualiza su coste: aparece la fila fantasma, sin pronóstico de combate.
    const enviadasAntes = await enviadas(page);
    await page.getByTestId("accion-esperar").hover();
    await expect(fantasma(page)).toHaveCount(1);
    const utEsperar = Number(await fantasma(page).getAttribute("data-ut"));
    expect(utEsperar).toBe(
      Number(await barra(page).getAttribute("data-inicio")) +
        Number(await barra(page).getAttribute("data-previsto")),
    );
    await expect(pronostico(page)).toHaveCount(0);
    await evidencia(page, "fila-fantasma-al-senalar-esperar");
    // «Mover» cuesta más que «Esperar»: la fila fantasma se va más tarde en la línea de tiempo.
    await page.getByTestId("accion-mover").hover();
    await expect
      .poll(async () => Number(await fantasma(page).getAttribute("data-ut")))
      .toBeGreaterThan(utEsperar);
    await evidencia(page, "fila-fantasma-al-senalar-mover");
    await page.mouse.move(2, 2);
    await expect(fantasma(page)).toHaveCount(0);
    expect(await enviadas(page)).toBe(enviadasAntes);
  });

  test("TC-385 [alternativo] hechizo: el pronóstico avisa de la probabilidad de fallo y de una casilla sin unidades", async ({
    page,
    evidencia,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40&ejercito=mage");
    await esperarMiTurno(page);
    await page.getByTestId("accion-spell.magic_missile").click();
    const alcance = await objetivos(page);
    expect(alcance.length).toBeGreaterThan(0);
    // Los hechizos no tienen objetivo por defecto: hay que señalar una casilla del alcance.
    await expect(page.getByTestId("pronostico-vacio")).toContainText("Pasa el ratón");
    await evidencia(page, "hechizo-sin-casilla-senalada");
    const celda = alcance[0] as Cell;
    await senalar(page, celda);
    await expect(pronostico(page)).toHaveAttribute("data-tipo", "hechizo");
    await expect(pronostico(page)).toHaveAttribute("data-casilla", `${celda[0]},${celda[1]}`);
    await expect(pronostico(page)).toHaveAttribute("data-fallo-hechizo", "0.100");
    await expect(pronostico(page)).toHaveAttribute("data-afectados", "0");
    await expect(pronostico(page)).toHaveAttribute("data-contraataque", "false");
    await expect(pronostico(page)).toContainText("Ninguna unidad afectada");
    await expect(page.getByTestId("pronostico-linea")).toContainText("actuarás de nuevo en UT");
    await expect(fantasma(page)).toHaveCount(1);
    await evidencia(page, "hechizo-sobre-casilla-vacia");
    // Fuera del alcance deja de haber pronóstico.
    await page.mouse.move(2, 2);
    await expect(pronostico(page)).toHaveCount(0);
    expect(errores).toEqual([]);
  });

  test("TC-386 [alternativo] arco a distancia: el objetivo no contraataca y el veredicto de muerte es coherente", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40&ejercito=archer");
    const celda = await buscarObjetivo(page, "weapon.bow");
    await senalar(page, celda);
    await expect(pronostico(page)).toHaveAttribute("data-casilla", `${celda[0]},${celda[1]}`);
    await expect(pronostico(page)).toHaveAttribute("data-contraataque", "false");
    // D-8: sin contraataque el bocadillo no dice nada (una línea menos).
    await expect(page.getByTestId("pronostico-contraataque")).toHaveCount(0);
    const muerte = await num(page, "data-muerte");
    const despues = await num(page, "data-pv-despues");
    const veredicto = page.getByTestId("pronostico-muerte");
    // D-8: «Lo derriba», «Puede derribarlo (N %)» o «Lo deja en X–Y PV».
    if (muerte >= 1) {
      await expect(veredicto).toHaveText(/^\s*Lo derriba$/);
      expect(despues).toBe(0);
    } else if (muerte > 0) {
      await expect(veredicto).toContainText("Puede derribarlo");
    } else {
      await expect(veredicto).toHaveText(
        /Lo deja en \d+(–\d+)? PV|Puede derribarlo \(menos del 1 %\)/,
      );
    }
    await evidencia(page, "arco-sin-contraataque");
  });
});
