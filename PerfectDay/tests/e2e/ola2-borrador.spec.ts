// DEC-053 «movimiento en borrador» y pulido del pronóstico (Ola 2, carril I).
// Modo práctica local (LocalConnection) salvo TC-436 (servidor real, partida contra la IA del servidor).
import type { Browser, Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { iaPorMi, jugadaIa, enAjustes } from "./ajustes";
import { abrirEnLinea } from "./portada";

type Cell = readonly [number, number];
const CARGA = { timeout: 30_000 };

const tablero = (page: Page) => page.getByTestId("tablero");
const panel = (page: Page) => page.getByTestId("panel-acciones");
const botonesArma = (page: Page) => page.locator('[data-testid^="accion-weapon."]');

async function esperarMiTurno(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
}

async function celdas(page: Page, attr: "mover" | "objetivo" | "alcance"): Promise<Cell[]> {
  return JSON.parse(
    (await tablero(page).getAttribute(`data-resaltados-${attr}`)) ?? "[]",
  ) as Cell[];
}

const contador = async (page: Page, attr: "enviadas" | "confirmadas") =>
  Number(await panel(page).getAttribute(`data-intenciones-${attr}`));

async function pos(page: Page): Promise<string> {
  return (await page.getByTestId("unidad-activa").getAttribute("data-pos")) ?? "";
}

async function puntoDe(page: Page, c: Cell): Promise<{ x: number; y: number }> {
  return page.evaluate(([x, y]) => {
    const t = window.__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
}

/**
 * P-14 (ola 3.1): la cola de turnos es más ancha y deja menos escenario; de varias casillas se elige la última que
 * cae en el lienzo del tablero, sin ventana ni botón encima (si no, el clic iría a otra parte).
 */
/** Las casillas de `cs` que caen sobre el lienzo del tablero (sin ventana encima). */
async function sobreElLienzo(page: Page, cs: readonly Cell[]): Promise<Cell[]> {
  const out: Cell[] = [];
  for (const c of cs) {
    const p = await puntoDe(page, c);
    if (
      await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === "CANVAS", [
        p.x,
        p.y,
      ] as const)
    )
      out.push(c);
  }
  return out;
}

async function ultimaVisible(page: Page, cs: readonly Cell[]): Promise<Cell> {
  for (const c of [...cs].reverse()) {
    const p = await puntoDe(page, c);
    // El clic llega al tablero si lo primero bajo el punto es su lienzo (no una ventana ni un botón encima).
    const libre = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.tagName === "CANVAS",
      [p.x, p.y] as const,
    );
    if (libre) return c;
  }
  return cs.at(-1) as Cell;
}

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await puntoDe(page, c);
  await page.mouse.click(p.x, p.y);
}

/** Espera (sin mover) hasta una unidad propia que pueda moverse; deja «Mover» seleccionado. */
async function unidadQueMueve(page: Page): Promise<Cell[]> {
  for (let i = 0; i < 15; i++) {
    await esperarMiTurno(page);
    await page.getByTestId("accion-mover").click();
    const mover = await celdas(page, "mover");
    if (mover.length > 0) return mover;
    await page.getByTestId("accion-esperar").click();
  }
  throw new Error("ninguna unidad propia pudo moverse");
}

/** Primera arma con objetivo (la deja seleccionada) o null. */
async function armaConObjetivo(page: Page): Promise<string | null> {
  const armas = botonesArma(page);
  for (let k = 0; k < (await armas.count()); k++) {
    const b = armas.nth(k);
    await b.click();
    if ((await celdas(page, "objetivo")).length > 0)
      return (await b.getAttribute("data-testid")) ?? "";
    await b.click();
  }
  return null;
}

test.describe("DEC-053 movimiento en borrador", () => {
  test("TC-432 mover en borrador, ver el alcance desde el destino, deshacer, volver a mover y atacar (se envían Move y Attack)", async ({
    page,
    evidencia,
  }) => {
    // Ola 5: hasta 30 turnos con animación (borrador + deshacer en cada destino); con la máquina cargada pasaba de 5 min.
    test.setTimeout(600_000);
    await page.goto("/?modo=practica&semilla=7&ia=40&anim=0.2");
    await enAjustes(page, (m) =>
      expect(m.getByTestId("pref-borrador")).toHaveAttribute("aria-pressed", "true", CARGA),
    );
    await evidencia(page, "inicio-borrador-activado");
    // Prueba destinos con borrador + deshacer hasta uno desde el que un arma tenga objetivo.
    for (let turno = 0; turno < 30; turno++) {
      const mover = await unidadQueMueve(page);
      const origen = await pos(page);
      const confirmadas = await contador(page, "confirmadas");
      const lineas = await page.getByTestId("registro-linea").count();
      // Alcance del primer arma desde el origen, para comparar con el del destino.
      await botonesArma(page).first().click();
      const alcanceOrigen = await celdas(page, "alcance");
      await botonesArma(page).first().click();
      // Ola 3.1: solo destinos que se ven (la cola de turnos deja menos escenario). Ola 5 (TC-432): se comprueba
      // justo antes de pulsar cada uno: la cámara sigue a la unidad en borrador (foco en el destino) y al deshacer no
      // vuelve, así que una casilla que se veía al principio puede haber quedado bajo el menú de acciones.
      for (const destino of mover.slice(-8)) {
        if ((await sobreElLienzo(page, [destino])).length === 0) continue;
        await page.getByTestId("accion-mover").click();
        await clicCelda(page, destino);
        await expect(panel(page)).toHaveAttribute("data-borrador", "true");
        await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
        expect(await pos(page)).toBe(`${destino[0]},${destino[1]}`);
        expect(await contador(page, "confirmadas")).toBe(confirmadas); // nada enviado
        // Ola 6 (A-14): sin coordenadas en el texto; el destino va en data-destino.
        await expect(
          page.locator(
            `[data-testid="registro-linea"][data-destino="${destino[0]},${destino[1]}"]`,
          ),
        ).not.toHaveCount(0);
        const arma = await armaConObjetivo(page);
        if (arma) {
          await evidencia(page, "borrador-en-el-destino-con-objetivo");
          // El alcance se calcula desde el destino.
          await page.getByTestId(arma).click();
          await page.getByTestId(arma).click();
          const alcanceDestino = await celdas(page, "alcance");
          if (arma === (await botonesArma(page).first().getAttribute("data-testid")))
            expect(alcanceDestino).not.toEqual(alcanceOrigen);
          // Deshacer: vuelve al origen, sin enviar nada y sin la línea del registro.
          await page.getByTestId("deshacer").click();
          await expect(panel(page)).toHaveAttribute("data-borrador", "false");
          expect(await pos(page)).toBe(origen);
          expect(await contador(page, "confirmadas")).toBe(confirmadas);
          await expect(page.getByTestId("registro-linea")).toHaveCount(lineas);
          await expect(page.getByTestId("deshacer")).toHaveCount(0);
          await evidencia(page, "deshecho-vuelve-al-origen");
          // Volver a mover al mismo destino y atacar: se envían Move y Attack.
          await page.getByTestId("accion-mover").click();
          await clicCelda(page, destino);
          await expect(panel(page)).toHaveAttribute("data-borrador", "true");
          await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
          await page.getByTestId(arma).click();
          const objetivo = (await celdas(page, "objetivo"))[0] as Cell;
          await evidencia(page, "otra-vez-en-borrador-antes-de-atacar");
          await clicCelda(page, objetivo);
          await expect.poll(() => contador(page, "confirmadas")).toBe(confirmadas + 2);
          await expect(panel(page)).toHaveAttribute("data-borrador", "false");
          await expect(page.getByTestId("registro-combate")).toContainText(/ataca a|prepara/);
          await expect(page.getByTestId("aviso-rechazo")).toHaveCount(0);
          await evidencia(page, "move-y-attack-enviados");
          return;
        }
        await page.getByTestId("deshacer").click();
        await expect(panel(page)).toHaveAttribute("data-borrador", "false");
        expect(await pos(page)).toBe(origen);
      }
      await page.getByTestId("accion-esperar").click();
      await expect.poll(() => contador(page, "confirmadas")).toBe(confirmadas + 1);
    }
    throw new Error("ningún destino dio un objetivo en 30 turnos");
  });

  test("TC-433 [alternativo] si el servidor rechaza el Move, el borrador se deshace y se muestra el rechazo", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/?modo=practica&semilla=7&ia=40&anim=0&rechazar=Move");
    const mover = await unidadQueMueve(page);
    const origen = await pos(page);
    const id = await page.getByTestId("unidad-activa").getAttribute("data-unidad");
    const confirmadas = await contador(page, "confirmadas");
    await clicCelda(page, mover.at(-1) as Cell);
    await expect(panel(page)).toHaveAttribute("data-borrador", "true");
    await expect(page.getByTestId("aviso-rechazo")).toHaveCount(0);
    await evidencia(page, "borrador-antes-de-confirmar");
    await page.getByTestId("accion-esperar").click();
    await expect(page.getByTestId("aviso-rechazo")).toHaveAttribute(
      "data-motivo",
      "RECHAZO_DE_PRUEBA",
    );
    await expect(panel(page)).toHaveAttribute("data-borrador", "false");
    expect(await pos(page)).toBe(origen);
    await expect(page.getByTestId("unidad-activa")).toHaveAttribute("data-unidad", id ?? "");
    expect(await contador(page, "confirmadas")).toBe(confirmadas + 1); // solo el Move; Esperar no
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true");
    await evidencia(page, "rechazo-y-unidad-en-el-origen");
  });

  test("TC-434 [alternativo] con la preferencia desactivada el movimiento se envía al instante y se recuerda", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/?modo=practica&semilla=7&ia=40&anim=0");
    await enAjustes(page, async (m) => {
      await m.getByTestId("pref-borrador").click();
      await expect(m.getByTestId("pref-borrador")).toHaveAttribute("aria-pressed", "false");
    });
    const mover = await unidadQueMueve(page);
    const confirmadas = await contador(page, "confirmadas");
    const destino = mover.at(-1) as Cell;
    await clicCelda(page, destino);
    await expect.poll(() => contador(page, "confirmadas")).toBe(confirmadas + 1);
    await expect(panel(page)).toHaveAttribute("data-borrador", "false");
    await expect(page.getByTestId("deshacer")).toHaveCount(0);
    await expect(page.getByTestId("accion-mover")).toBeDisabled();
    await evidencia(page, "movido-sin-borrador");
    await page.reload();
    await enAjustes(page, (m) =>
      expect(m.getByTestId("pref-borrador")).toHaveAttribute("aria-pressed", "false", CARGA),
    );
    await evidencia(page, "preferencia-recordada-tras-recargar");
  });

  test("TC-435 [alternativo] «Jugada de la IA» e «IA juega por mí» envían directo, sin borrador", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.goto("/?modo=practica&semilla=7&ia=20&anim=0");
    for (let i = 0; i < 6; i++) {
      await esperarMiTurno(page);
      const antes = await contador(page, "confirmadas");
      await jugadaIa(page);
      await expect.poll(() => contador(page, "confirmadas")).toBe(antes + 1);
      await expect(panel(page)).toHaveAttribute("data-borrador", "false");
    }
    await evidencia(page, "jugadas-de-la-ia-confirmadas");
    await iaPorMi(page);
    const inicio = await contador(page, "confirmadas");
    await expect
      .poll(() => contador(page, "confirmadas"), { timeout: 60_000 })
      .toBeGreaterThan(inicio + 5);
    await expect(panel(page)).toHaveAttribute("data-borrador", "false");
    await iaPorMi(page, false);
    expect(await contador(page, "confirmadas")).toBe(await contador(page, "enviadas"));
    await evidencia(page, "ia-juega-por-mi-sin-borrador");
  });
});

async function entrar(browser: Browser, alias: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/?anim=0&ia=50");
  await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
  await page.getByTestId("login-fake-nombre").fill(alias);
  await page.getByTestId("login-fake").click();
  const confirmar = page.getByTestId("alias-confirmar");
  await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
  if (await confirmar.isVisible()) {
    await page.getByTestId("alias-texto").fill(alias);
    await confirmar.click();
  }
  await page.getByTestId("entrar-lobby").click();
  await expect(page.getByTestId("lobby")).toBeVisible();
  return page;
}

test("TC-436 [alternativo, servidor real] en línea no hay borrador: el movimiento se envía al instante", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(180_000);
  const page = await entrar(browser, "Dalia");
  const fase = (f: string) =>
    expect(page.getByTestId("sala")).toHaveAttribute("data-fase", f, { timeout: 15_000 });
  await page.getByTestId("crear-ia").check();
  await page.getByTestId("crear-partida").click();
  await fase("EJERCITOS");
  await page.getByTestId("rango-nuevo").selectOption("1");
  await page.getByTestId("anadir-unit.soldier").click();
  await page.getByTestId("anadir-unit.archer").click();
  await page.getByTestId("enviar-ejercito").click();
  await fase("MAPA");
  await page.getByTestId("mapa-map.vado_12x9").click();
  await fase("DESPLIEGUE");
  await page.getByTestId("despliegue-auto").first().click();
  await fase("LISTOS");
  await page.getByTestId("listo").click();
  await expect(page.getByTestId("partida")).toBeVisible(CARGA);
  await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "online");
  await enAjustes(page, async (m) => {
    await expect(m.getByTestId("sonido")).toBeVisible();
    await expect(m.getByTestId("pref-borrador")).toHaveCount(0);
  });
  const mover = await unidadQueMueve(page);
  const confirmadas = await contador(page, "confirmadas");
  const destino = await ultimaVisible(page, mover);
  await clicCelda(page, destino);
  await expect.poll(() => contador(page, "confirmadas")).toBe(confirmadas + 1);
  await expect(panel(page)).toHaveAttribute("data-borrador", "false");
  await expect(page.getByTestId("deshacer")).toHaveCount(0);
  await expect.poll(() => pos(page)).toBe(`${destino[0]},${destino[1]}`);
  await evidencia(page, "en-linea-movido-al-instante");
  await page.context().close();
});

/** Juega con «Jugada de la IA» hasta que un arma tenga objetivo al empezar un turno propio. */
async function buscarObjetivo(page: Page): Promise<Cell> {
  for (let i = 0; i < 80; i++) {
    await esperarMiTurno(page);
    if (await armaConObjetivo(page)) return (await celdas(page, "objetivo"))[0] as Cell;
    const antes = await contador(page, "enviadas");
    await jugadaIa(page);
    await expect.poll(() => contador(page, "enviadas")).toBe(antes + 1);
  }
  throw new Error("ningún objetivo en 80 jugadas");
}

const caja = async (page: Page, id: string) => {
  const b = await page.getByTestId(id).boundingBox();
  if (!b) throw new Error(`${id} sin caja`);
  return { y: Math.round(b.y), h: Math.round(b.height) };
};

test.describe("DEC-048 pulido del pronóstico", () => {
  test("TC-437 [alternativo] el pronóstico y la fila fantasma no desplazan los paneles de abajo", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.goto("/?modo=practica&semilla=7&ia=40&anim=0&ejercito=soldier,lancer");
    const objetivo = await buscarObjetivo(page);
    await page.mouse.move(2, 2);
    const fichaAntes = await caja(page, "accion-ficha-completa");
    const pilaAntes = await caja(page, "pila");
    const registroAntes = await caja(page, "registro-combate");
    const p = await puntoDe(page, objetivo);
    await page.mouse.move(p.x, p.y);
    await expect(page.getByTestId("pronostico")).toBeVisible();
    await expect(page.getByTestId("pila-fantasma")).toHaveCount(1);
    expect(await caja(page, "accion-ficha-completa")).toEqual(fichaAntes);
    expect(await caja(page, "pila")).toEqual(pilaAntes);
    expect(await caja(page, "registro-combate")).toEqual(registroAntes);
    await evidencia(page, "pronostico-superpuesto-sin-desplazar");
    await page.getByTestId("accion-esperar").hover();
    await expect(page.getByTestId("pila-fantasma")).toHaveCount(1);
    expect(await caja(page, "registro-combate")).toEqual(registroAntes);
    // Sin arma elegida ni acción señalada no hay fila fantasma: la pila y el registro no se mueven.
    await page.locator('[data-testid^="accion-weapon."][aria-pressed="true"]').click();
    await page.mouse.move(2, 2);
    await expect(page.getByTestId("pila-fantasma")).toHaveCount(0);
    expect(await caja(page, "pila")).toEqual(pilaAntes);
    expect(await caja(page, "registro-combate")).toEqual(registroAntes);
    await evidencia(page, "sin-fila-fantasma-mismo-sitio");
  });

  test.describe("táctil", () => {
    test.use({ hasTouch: true });

    test("TC-438 [alternativo] en táctil el primer toque muestra el pronóstico y el segundo confirma", async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(180_000);
      await page.goto("/?modo=practica&semilla=7&ia=40&anim=0&ejercito=soldier,lancer");
      const objetivo = await buscarObjetivo(page);
      const antes = await contador(page, "enviadas");
      const p = await puntoDe(page, objetivo);
      await page.touchscreen.tap(p.x, p.y);
      await expect(page.getByTestId("pronostico")).toBeVisible();
      await expect(page.getByTestId("pronostico")).toHaveAttribute(
        "data-casilla",
        `${objetivo[0]},${objetivo[1]}`,
      );
      expect(await contador(page, "enviadas")).toBe(antes);
      await evidencia(page, "primer-toque-pronostico");
      await page.touchscreen.tap(p.x, p.y);
      await expect.poll(() => contador(page, "enviadas")).toBe(antes + 1);
      await expect(page.getByTestId("registro-combate")).toContainText(/ataca a|prepara/);
      await evidencia(page, "segundo-toque-confirma");
    });
  });
});
