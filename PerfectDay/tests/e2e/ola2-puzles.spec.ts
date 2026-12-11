// Ola 2, carril E: puzles tácticos «gana en N activaciones» (DEC-050). Todo es local (LocalConnection) y
// determinista: el primer puzle («alcance») lo resuelve la IA por defecto paso a paso («Paso de IA»), y
// terminar la activación sin actuar lo falla (lo comprueba también el test unitario TC-393).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { rulesetById } from "../../packages/content/src/index";
import { expect, test } from "./evidence";
import { abrirAjustes, cerrarAjustes } from "./ajustes";
import { elegirEnPortada } from "./portada";

const CLAVE = "perfectday.puzles.v1";
const PUZLE = "alcance";
const RAPIDO = "anim=0&ia=0";
/** La primera carga de la partida (Phaser en diferido) puede tardar con la máquina ocupada. */
const CARGA = { timeout: 60_000 };

type Cell = readonly [number, number];

/**
 * DEC-096: los puzles (PV, semilla y solución guardada) dependen del conjunto de reglas activo; el test lee los del
 * conjunto activo en vez de fijar sus cifras, como hace el cliente (`puzzleDataFor`).
 */
interface PasoGuardado {
  readonly type: string;
  readonly to?: Cell;
  readonly actionId?: string;
  readonly target?: Cell;
}
const DATOS = JSON.parse(
  readFileSync(
    join(
      dirname(fileURLToPath(import.meta.url)),
      "../../apps/client/src/game/puzzles",
      rulesetById().piezas.d3 ? "puzzles.v2.json" : "puzzles.json",
    ),
    "utf8",
  ),
) as {
  id: string;
  solved: { solution: PasoGuardado[]; solutions: number };
}[];
const guardado = (id: string) => {
  const p = DATOS.find((x) => x.id === id);
  if (!p) throw new Error(`puzle desconocido: ${id}`);
  return p.solved;
};

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(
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
  await page.mouse.click(p.x, p.y);
}

async function resaltadas(page: Page, attr: "mover" | "objetivo"): Promise<Cell[]> {
  return JSON.parse(
    (await page.getByTestId("tablero").getAttribute(`data-resaltados-${attr}`)) ?? "[]",
  ) as Cell[];
}

/** Elige un arma y dispara sobre el primer objetivo que resalta el tablero. */
async function atacar(page: Page, arma: string): Promise<void> {
  await page.getByTestId(`accion-${arma}`).click();
  await expect.poll(async () => (await resaltadas(page, "objetivo")).length).toBeGreaterThan(0);
  const [objetivo] = await resaltadas(page, "objetivo");
  if (!objetivo) throw new Error("sin objetivo");
  await clicCelda(page, objetivo);
}

async function esperarMiTurno(page: Page): Promise<void> {
  await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "puzle", CARGA);
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
}

/** Resuelve el puzle «alcance» con los pasos de la IA (mover hasta tener tiro y disparar). */
async function resolver(page: Page): Promise<void> {
  await esperarMiTurno(page);
  const resultado = page.getByTestId("puzle-resultado");
  for (let i = 0; i < 4 && !(await resultado.isVisible()); i++) {
    // EXP-CARTUCHO (DEC-086 modificada): «Jugada de la IA» está en el menú «Ajustes».
    const paso = (await abrirAjustes(page)).getByTestId("ia-paso");
    await expect(paso).toBeEnabled({ timeout: 30_000 });
    const antes = await page
      .getByTestId("panel-acciones")
      .getAttribute("data-intenciones-enviadas");
    await paso.click();
    await expect(page.getByTestId("panel-acciones")).not.toHaveAttribute(
      "data-intenciones-enviadas",
      antes ?? "",
    );
    await Promise.race([
      resultado.waitFor({ state: "visible", timeout: 30_000 }).catch(() => undefined),
      expect(paso)
        .toBeEnabled({ timeout: 30_000 })
        .catch(() => undefined),
    ]);
  }
  await cerrarAjustes(page);
  await expect(resultado).toBeVisible({ timeout: 30_000 });
}

test.describe("DEC-050 puzles tácticos", () => {
  test("TC-395 puzle desde la portada: lista pendiente, resolverlo, «Resuelto en 1» y lista «resuelto»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto(`/?${RAPIDO}`);
    await elegirEnPortada(page, "puzles"); // DEC-094: en su submenú
    await expect(page.getByTestId("puzles-lista")).toBeVisible();
    await expect(page.locator("[data-testid^='jugar-']")).toHaveCount(4);
    await expect(page.getByTestId(`puzle-${PUZLE}`)).toHaveAttribute("data-estado", "pendiente");
    await expect(page.getByTestId(`puzle-estado-${PUZLE}`)).toHaveText("Pendiente");
    await evidencia(page, "lista-de-puzles-pendientes");

    await page.getByTestId(`jugar-${PUZLE}`).click();
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-id", PUZLE);
    await expect(page.getByTestId("puzle-enunciado")).not.toBeEmpty();
    await esperarMiTurno(page);
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-restantes", "0");
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-usadas", "1");
    await evidencia(page, "puzle-en-juego-con-enunciado");

    await resolver(page);
    const resultado = page.getByTestId("puzle-resultado");
    await expect(resultado).toHaveAttribute("data-resultado", "resuelto");
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 1");
    await expect(page.getByTestId("puzle-sin-almacenamiento")).toHaveCount(0);
    await evidencia(page, "resuelto-en-1");
    const guardado = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE);
    expect(JSON.parse(guardado ?? "{}")).toEqual({ [PUZLE]: 1 });

    await page.getByTestId("puzle-volver-fin").click();
    await expect(page.getByTestId(`puzle-${PUZLE}`)).toHaveAttribute("data-estado", "resuelto");
    await expect(page.getByTestId(`puzle-estado-${PUZLE}`)).toHaveText("Resuelto en 1");
    await evidencia(page, "lista-con-el-puzle-resuelto");
    await page.getByTestId("puzles-salir").click();
    await expect(page.getByTestId("inicio")).toBeVisible();
  });

  test("TC-396 fallar el puzle («No era por ahí»), ver la solución en texto y reintentar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto(`/?modo=puzle&id=${PUZLE}&${RAPIDO}`);
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-id", PUZLE);
    await esperarMiTurno(page);
    await page.getByTestId("accion-terminar").click();
    const resultado = page.getByTestId("puzle-resultado");
    await expect(resultado).toBeVisible({ timeout: 60_000 });
    await expect(resultado).toHaveAttribute("data-resultado", "fallado");
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("No era por ahí");
    await evidencia(page, "puzle-fallado");
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE)).toBeNull();

    await page.getByTestId("puzle-ver-solucion-fin").click();
    const solucion = page.getByTestId("puzle-solucion");
    await expect(solucion.locator("li").first()).toBeVisible({ timeout: 120_000 });
    await expect(solucion).toContainText("atacar con");
    expect(Number(await page.getByTestId("puzle-soluciones").textContent())).toBeGreaterThan(0);
    await evidencia(page, "solucion-en-texto");

    await page.getByTestId("puzle-reintentar-fin").click();
    await expect(resultado).toHaveCount(0);
    await esperarMiTurno(page);
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-estado", "en-curso");
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-usadas", "1");
    await evidencia(page, "reintento-desde-la-posicion-inicial");
    await resolver(page);
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 1");
    await evidencia(page, "resuelto-tras-reintentar");
  });

  test("TC-424 [carril H] dificultad en estrellas, «Puzle siguiente» y el puzle «distancia» resuelto jugando: disparar, y rematar en la segunda activación", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(300_000);
    await page.goto(`/?modo=puzle&${RAPIDO}`);
    await expect(page.getByTestId("puzle-dificultad-alcance")).toHaveAttribute(
      "data-estrellas",
      "1",
    );
    await expect(page.getByTestId("puzle-dificultad-distancia")).toHaveAttribute(
      "data-estrellas",
      "2",
    );
    await evidencia(page, "lista-con-dificultad");
    await page.getByTestId(`jugar-${PUZLE}`).click();
    await resolver(page);
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 1");
    await evidencia(page, "alcance-resuelto-con-puzle-siguiente");
    await page.getByTestId("puzle-siguiente").click();
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-id", "distancia");
    await expect(page.getByTestId("puzle-resultado")).toHaveCount(0);

    // Activación 1: mover a (4,6) y disparar con el arco al Soldado en (4,3).
    await esperarMiTurno(page);
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    await page.getByTestId("accion-mover").click();
    await expect.poll(async () => (await resaltadas(page, "mover")).length).toBeGreaterThan(0);
    expect(await resaltadas(page, "mover")).toContainEqual([4, 6]);
    await clicCelda(page, [4, 6]);
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    await atacar(page, "weapon.bow");
    await evidencia(page, "primer-disparo");

    // Activación 2: el Soldado se ha acercado; la daga lo remata (es la solución guardada).
    await esperarMiTurno(page);
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-usadas", "2");
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    await atacar(page, "weapon.knife");
    const resultado = page.getByTestId("puzle-resultado");
    await expect(resultado).toBeVisible({ timeout: 60_000 });
    await expect(resultado).toHaveAttribute("data-resultado", "resuelto");
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 2");
    // «Ver solución» sale al momento: viene precalculada en los datos.
    await page.getByTestId("puzle-ver-solucion-fin").click();
    await expect(page.getByTestId("puzle-solucion").locator("li")).toHaveCount(
      guardado("distancia").solution.length,
      { timeout: 5_000 },
    );
    await expect(page.getByTestId("puzle-soluciones")).toHaveText(
      String(guardado("distancia").solutions),
    );
    await evidencia(page, "distancia-resuelto-en-2-con-solucion");

    // «Puzle siguiente» lleva a «contraataque»: golpear desde fuera del alcance de su espada.
    await page.getByTestId("puzle-siguiente").click();
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-id", "contraataque");
    await esperarMiTurno(page);
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
    // Se juega la solución guardada del conjunto activo: cada movimiento y cada ataque, en su orden.
    let primera = true;
    for (const paso of guardado("contraataque").solution) {
      await esperarMiTurno(page);
      await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
      if (paso.type === "Move" && paso.to) {
        await page.getByTestId("accion-mover").click();
        await expect.poll(async () => (await resaltadas(page, "mover")).length).toBeGreaterThan(0);
        await clicCelda(page, paso.to);
      } else if (paso.type === "Attack" && paso.actionId && paso.target) {
        await page.getByTestId(`accion-${paso.actionId}`).click();
        await expect
          .poll(async () => (await resaltadas(page, "objetivo")).length)
          .toBeGreaterThan(0);
        expect(await resaltadas(page, "objetivo")).toContainEqual(paso.target);
        await clicCelda(page, paso.target);
        if (primera) await evidencia(page, "lanzada-desde-fuera-de-su-alcance");
        primera = false;
      } else throw new Error(`paso de solución no previsto: ${paso.type}`);
    }
    await expect(resultado).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 2");
    await evidencia(page, "contraataque-resuelto-en-2");
  });

  test("TC-426 [carril H] la acción que el puzle prohíbe se rechaza con su motivo y no gasta la activación", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto(`/?modo=puzle&id=concentrar&${RAPIDO}`);
    await expect(page.getByTestId("puzle-enunciado")).toContainText("no se puede cargar");
    await expect(page.getByTestId("puzle-dificultad-concentrar")).toHaveAttribute(
      "data-estrellas",
      "3",
    );
    await esperarMiTurno(page);
    await page.getByTestId("accion-cargar").click();
    const aviso = page.getByTestId("aviso-rechazo");
    await expect(aviso).toBeVisible();
    await expect(aviso).toHaveAttribute("data-motivo", "INTENCION_PROHIBIDA");
    await expect(aviso).toContainText("En este puzle no se puede cargar");
    await expect(page.getByTestId("puzle")).toHaveAttribute("data-estado", "en-curso");
    await expect(page.getByTestId("puzle-restantes")).toHaveAttribute("data-usadas", "1");
    await evidencia(page, "carga-rechazada-con-motivo");
  });

  test("TC-397 id desconocido en la URL: aviso y lista de puzles; sin id, la lista", async ({
    page,
    evidencia,
  }) => {
    await page.goto(`/?modo=puzle&id=no-existe&${RAPIDO}`);
    await expect(page.getByTestId("puzles-lista")).toBeVisible();
    await expect(page.getByTestId("puzle-desconocido")).toContainText("no-existe");
    await expect(page.locator("[data-testid^='jugar-']")).toHaveCount(4);
    await expect(page.getByTestId("partida")).toHaveCount(0);
    await evidencia(page, "id-desconocido-con-aviso");
    await page.goto(`/?modo=puzle&${RAPIDO}`);
    await expect(page.getByTestId("puzles-lista")).toBeVisible();
    await expect(page.getByTestId("puzle-desconocido")).toHaveCount(0);
    await evidencia(page, "sin-id-lista");
  });

  test("TC-398 localStorage no disponible: el puzle se juega y se resuelve, con aviso de que no se guardó", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.addInitScript(() => {
      const denegar = () => {
        throw new Error("almacenamiento denegado");
      };
      Storage.prototype.getItem = denegar;
      Storage.prototype.setItem = denegar;
    });
    await page.goto(`/?modo=puzle&id=${PUZLE}&${RAPIDO}`);
    await resolver(page);
    await expect(page.getByTestId("puzle-veredicto")).toHaveText("Resuelto en 1");
    await expect(page.getByTestId("puzle-sin-almacenamiento")).toBeVisible();
    await evidencia(page, "resuelto-sin-almacenamiento");
    await page.getByTestId("puzle-volver-fin").click();
    await expect(page.getByTestId(`puzle-${PUZLE}`)).toHaveAttribute("data-estado", "pendiente");
    await evidencia(page, "lista-sigue-pendiente");
  });
});
