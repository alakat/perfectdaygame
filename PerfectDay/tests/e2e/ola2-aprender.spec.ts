// Ola 2, carril F: enciclopedia autogenerada (DEC-051) y tutorial jugable (DEC-052).
// La enciclopedia no necesita sesión; con el servidor falso (?falso=1) el catálogo vigente trae la
// unidad de la comunidad publicada por Carla al arrancar.
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";

declare global {
  interface Window {
    __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
  }
}

type Cell = [number, number];
const RAPIDO = "anim=0&ia=0";
const CLAVE_TUTORIAL = "perfectday.tutorial.v1";
/** La primera carga de la partida (Phaser en diferido) puede tardar con la máquina ocupada. */
const CARGA = { timeout: 60_000 };
const tablero = (page: Page) => page.getByTestId("tablero");
const guia = (page: Page) => page.getByTestId("guia-tutorial");

async function miTurno(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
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

/** Selecciona «Mover» y hace clic en la casilla alcanzable indicada. */
async function mover(page: Page, a: Cell): Promise<void> {
  await page.getByTestId("accion-mover").click();
  await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
  expect(await celdas(page, "mover")).toContainEqual(a);
  await clicCelda(page, a);
}

test.describe("DEC-051 enciclopedia autogenerada", () => {
  test("TC-401 enciclopedia desde la portada: secciones generadas del catálogo, buscador y rejilla de alcance", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?falso=1");
    await page.getByTestId("enciclopedia").click();
    const pantalla = page.getByTestId("enciclopedia-pantalla");
    await expect(pantalla).toBeVisible();
    await expect(pantalla).toHaveAttribute("data-origen", "vigente");
    // 8 unidades originales + la de Carla; el resto, lo que hay en el catálogo embebido.
    await expect(page.getByTestId("enc-pestana-unidades")).toHaveAttribute("data-resultados", "9");
    await expect(page.getByTestId("enc-pestana-hechizos")).toHaveAttribute("data-resultados", "3");
    await expect(page.getByTestId("enc-pestana-apoyos")).toHaveAttribute("data-resultados", "3");
    await expect(page.getByTestId("enc-pestana-estados")).toHaveAttribute("data-resultados", "2");
    await expect(page.getByTestId("enc-pestana-terrenos")).toHaveAttribute("data-resultados", "3");
    const arquero = page.locator('[data-entrada="unidades:unit.archer"]');
    await expect(arquero.getByTestId("enc-nombre")).toHaveText("Arquero");
    await expect(arquero).toContainText("Clase Arquero");
    await expect(arquero).toContainText("18 puntos");
    await expect(arquero.locator('[data-atributo="MOV"]')).toHaveText("4");
    await expect(arquero.locator("svg[data-arte]")).toBeVisible();
    await expect(arquero.getByTestId("enc-autor")).toHaveAttribute("data-autor", "PerfectDay");
    await evidencia(page, "unidades");

    for (const s of ["armas", "hechizos", "apoyos", "estados", "terrenos"]) {
      await page.getByTestId(`enc-pestana-${s}`).click();
      await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", s);
      await expect(page.getByTestId("enc-entrada").first()).toBeVisible();
      await evidencia(page, `seccion-${s}`);
    }

    // Buscador sin acentos: «canon» encuentra el Cañón y salta a su sección; su rejilla sale de los datos.
    await page.getByTestId("enciclopedia-buscar").fill("canon");
    await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", "armas");
    await expect(page.getByTestId("enc-entrada")).toHaveCount(1);
    await expect(page.getByTestId("enc-nombre")).toHaveText("Cañón");
    const rejilla = page.getByTestId("enc-rejilla-weapon.cannon");
    await expect(rejilla).toHaveAttribute("data-alcance", "4");
    await page.getByTestId("enc-rejilla-weapon.cannon-4-3").click();
    await expect(rejilla).not.toHaveAttribute("data-area", "0");
    await evidencia(page, "busqueda-canon-con-rejilla");

    await page.getByTestId("enciclopedia-volver").click();
    await expect(page.getByTestId("inicio")).toBeVisible();
  });

  test("TC-402 búsqueda sin resultados y servidor caído: aviso y catálogo embebido", async ({
    page,
    evidencia,
  }) => {
    await page.route(/\/api\//, (r) => r.abort());
    await page.goto("/?modo=enciclopedia");
    const pantalla = page.getByTestId("enciclopedia-pantalla");
    await expect(pantalla).toBeVisible();
    await expect(pantalla).toHaveAttribute("data-origen", "embebido");
    await expect(page.getByTestId("enc-pestana-unidades")).toHaveAttribute("data-resultados", "8");
    await evidencia(page, "catalogo-embebido");

    await page.getByTestId("enciclopedia-buscar").fill("dragón de tres cabezas");
    await expect(page.getByTestId("enciclopedia-sin-resultados")).toBeVisible();
    await expect(page.getByTestId("enc-entrada")).toHaveCount(0);
    for (const s of ["unidades", "armas", "hechizos", "apoyos", "estados", "terrenos"])
      await expect(page.getByTestId(`enc-pestana-${s}`)).toHaveAttribute("data-resultados", "0");
    await evidencia(page, "sin-resultados");

    await page.getByTestId("enciclopedia-buscar").fill("");
    await expect(page.getByTestId("enciclopedia-sin-resultados")).toHaveCount(0);
    await expect(page.getByTestId("enc-entrada")).toHaveCount(8);
    await evidencia(page, "busqueda-borrada");
  });

  test("TC-403 enlaces cruzados: de la unidad a su arma y del arma a las unidades que la usan", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=enciclopedia&falso=1");
    const lancero = page.locator('[data-entrada="unidades:unit.lancer"]');
    await expect(lancero).toBeVisible();
    await lancero.locator('[data-destino="armas:weapon.spear"]').click();
    await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", "armas");
    const lanza = page.locator('[data-entrada="armas:weapon.spear"]');
    await expect(lanza).toHaveAttribute("data-destacada", "true");
    await expect(lanza.getByTestId("enc-nombre")).toHaveText("Lanza");
    await expect(page.getByTestId("enc-rejilla-weapon.spear")).toBeVisible();
    await evidencia(page, "de-lancero-a-lanza");

    const usan = lanza.locator('[data-grupo="La usan"]');
    await expect(usan.locator('[data-destino="unidades:unit.lancer"]')).toBeVisible();
    await usan.locator('[data-destino="unidades:unit.lancer"]').click();
    await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", "unidades");
    await expect(lancero).toHaveAttribute("data-destacada", "true");
    // Del lancero a su apoyo, y del apoyo a quien lo da.
    await lancero.locator('[data-destino="apoyos:support.shields"]').click();
    const muro = page.locator('[data-entrada="apoyos:support.shields"]');
    await expect(muro).toHaveAttribute("data-destacada", "true");
    await expect(muro.locator('[data-destino="unidades:unit.lancer"]')).toBeVisible();
    await evidencia(page, "de-lancero-a-su-apoyo");
  });

  test("TC-404 unidad de la comunidad en el catálogo vigente: autor, versión y su arma nueva", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=enciclopedia&falso=1");
    await expect(page.getByTestId("enciclopedia-pantalla")).toHaveAttribute(
      "data-origen",
      "vigente",
    );
    await page.getByTestId("enciclopedia-buscar").fill("guardia de carla");
    const guardia = page.getByTestId("enc-entrada");
    await expect(guardia).toHaveCount(1);
    await expect(guardia).toHaveAttribute("data-comunidad", "true");
    const autor = guardia.getByTestId("enc-autor");
    await expect(autor).toHaveAttribute("data-autor", "Carla");
    await expect(autor).toHaveAttribute("data-version", "1");
    await expect(autor).toContainText("Unidad de la comunidad, por Carla");
    await expect(guardia.locator("svg[data-arte='sprite.soldier.3']")).toBeVisible();
    await evidencia(page, "unidad-de-la-comunidad");

    // Su arma nueva (publicada con la unidad) también tiene entrada y enlaza de vuelta.
    await guardia.locator('[data-grupo="Acciones"] [data-testid="enc-enlace"]').first().click();
    const alabarda = page.locator('[data-destacada="true"]');
    await expect(alabarda.getByTestId("enc-nombre")).toHaveText("Alabarda");
    await expect(alabarda.locator('[data-grupo="La usan"]')).toContainText("Guardia de Carla");
    await evidencia(page, "arma-de-la-comunidad");
  });
});

test.describe("DEC-052 tutorial jugable", () => {
  test("TC-406 lección 1 desde la portada: la guía avanza al mover, atacar y terminar, y el progreso se guarda", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.goto(`/?${RAPIDO}`);
    await page.getByTestId("tutorial").click();
    await expect(page.getByTestId("tutorial-menu")).toBeVisible();
    await expect(page.getByTestId("tutorial-leccion-1")).toHaveAttribute(
      "data-completada",
      "false",
    );
    await expect(page.getByTestId("tutorial-leccion-2")).toBeVisible();
    await evidencia(page, "menu-de-lecciones");

    await page.getByTestId("tutorial-leccion-1").click();
    await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "tutorial", CARGA);
    await expect(page.getByTestId("partida")).toHaveAttribute("data-semilla", "101");
    await expect(guia(page)).toHaveAttribute("data-leccion", "1");
    await expect(guia(page)).toHaveAttribute("data-paso", "1");
    await expect(guia(page)).toHaveAttribute("data-pasos", "3");
    await expect(page.getByTestId("guia-paso")).toContainText("Paso 1 de 3: Mueve");
    await miTurno(page);
    await evidencia(page, "paso-1-mueve");

    await mover(page, [6, 2]);
    await expect(guia(page)).toHaveAttribute("data-paso", "2");
    await expect(page.getByTestId("guia-paso")).toContainText("Paso 2 de 3: Ataca");
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await evidencia(page, "paso-2-ataca");

    await page.getByTestId("accion-weapon.blade").first().click();
    await expect.poll(async () => await celdas(page, "objetivo")).toContainEqual([7, 2]);
    await clicCelda(page, [7, 2]);
    // Atacar cierra la activación: se cumplen el paso 2 y el 3.
    await expect(guia(page)).toHaveAttribute("data-completa", "true");
    await expect(page.getByTestId("guia-completada")).toContainText("Lección completada");
    await expect(page.getByTestId("tutorial-sin-almacenamiento")).toHaveCount(0);
    await expect(page.getByTestId("guia-siguiente")).toHaveAttribute(
      "href",
      /modo=tutorial.*leccion=2|leccion=2.*modo=tutorial/,
    );
    const guardado = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_TUTORIAL);
    expect(JSON.parse(guardado ?? "{}")).toEqual({ version: 1, completadas: [1] });
    await evidencia(page, "leccion-completada");

    await page.getByTestId("guia-salir").click();
    await expect(page.getByTestId("tutorial-menu")).toHaveAttribute("data-completadas", "1");
    await expect(page.getByTestId("tutorial-leccion-1")).toHaveAttribute("data-completada", "true");
    await evidencia(page, "menu-con-la-leccion-completada");
  });

  test("TC-407 lección desconocida en la URL: menú de lecciones con aviso, sin partida", async ({
    page,
    evidencia,
  }) => {
    await page.goto(`/?modo=tutorial&leccion=99&${RAPIDO}`);
    await expect(page.getByTestId("tutorial-menu")).toBeVisible();
    await expect(page.getByTestId("tutorial-leccion-desconocida")).toBeVisible();
    await expect(page.getByTestId("partida")).toHaveCount(0);
    await evidencia(page, "leccion-99-desconocida");
    await page.goto(`/?modo=tutorial&leccion=abc&${RAPIDO}`);
    await expect(page.getByTestId("tutorial-leccion-desconocida")).toBeVisible();
    // Sin lección: el menú, sin aviso; y volver lleva a la portada.
    await page.goto(`/?modo=tutorial&${RAPIDO}`);
    await expect(page.getByTestId("tutorial-menu")).toBeVisible();
    await expect(page.getByTestId("tutorial-leccion-desconocida")).toHaveCount(0);
    await evidencia(page, "menu-sin-aviso");
    await page.getByTestId("tutorial-volver").click();
    await expect(page.getByTestId("inicio")).toBeVisible();
  });

  test("TC-408 hacer otra cosa no avanza: terminar la activación sin mover deja la guía en el paso 1", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.goto(`/?modo=tutorial&leccion=1&${RAPIDO}`);
    await expect(guia(page)).toHaveAttribute("data-paso", "1", CARGA);
    await miTurno(page);
    await page.getByTestId("accion-terminar").click();
    await expect(page.getByTestId("reloj")).not.toHaveText("UT 8", CARGA);
    await miTurno(page);
    await expect(guia(page)).toHaveAttribute("data-paso", "1");
    await expect(guia(page)).toHaveAttribute("data-completa", "false");
    await expect(page.getByTestId("guia-paso")).toContainText("Paso 1 de 3: Mueve");
    await evidencia(page, "sigue-en-el-paso-1-tras-terminar");
    // Al hacer lo que pide el paso, sí avanza.
    const alcanzables = await (async () => {
      await page.getByTestId("accion-mover").click();
      await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
      return celdas(page, "mover");
    })();
    await clicCelda(page, alcanzables[0] as Cell);
    await expect(guia(page)).toHaveAttribute("data-paso", "2");
    await evidencia(page, "avanza-al-mover");
  });

  test("TC-409 lección 2 sin localStorage: se completa igual y avisa de que no se guardó", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("almacenamiento denegado", "SecurityError");
        },
      });
    });
    await page.goto(`/?modo=tutorial&leccion=2&${RAPIDO}`);
    await expect(guia(page)).toHaveAttribute("data-leccion", "2", CARGA);
    await expect(guia(page)).toHaveAttribute("data-pasos", "4");
    await miTurno(page);
    await expect(page.getByTestId("guia-paso")).toContainText("Paso 1 de 4");
    await evidencia(page, "paso-1-espera");

    await page.getByTestId("accion-esperar").click();
    await expect(guia(page)).toHaveAttribute("data-paso", "2");
    await miTurno(page);
    await evidencia(page, "paso-2-vuelves-pronto");

    await page.getByTestId("accion-mover").click();
    await expect.poll(async () => (await celdas(page, "mover")).length).toBeGreaterThan(0);
    await expect(page.getByTestId("barra-ut")).toBeVisible();
    await clicCelda(page, (await celdas(page, "mover"))[0] as Cell);
    await expect(guia(page)).toHaveAttribute("data-paso", "3");
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await page.getByTestId("accion-terminar").click();
    // Paso 4: se cumple cuando el jugador recupera el mando.
    await expect(guia(page)).toHaveAttribute("data-completa", "true", CARGA);
    await expect(page.getByTestId("guia-completada")).toBeVisible();
    await expect(page.getByTestId("tutorial-sin-almacenamiento")).toBeVisible();
    await expect(page.getByTestId("guia-siguiente")).toHaveCount(0);
    await evidencia(page, "completada-sin-guardar");
  });
});
