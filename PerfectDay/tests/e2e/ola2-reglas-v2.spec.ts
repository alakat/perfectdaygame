// DEC-096 y DEC-097 (ESP-013): el juego con el conjunto de reglas activo. TC-991: una senda guardada con otro
// conjunto de reglas no se carga y avisa. TC-996: con el daño sin tiradas, el pronóstico da una cifra.
import type { Page } from "@playwright/test";
import { rulesetById } from "../../packages/content/src/index";
import { serializeRun } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import { jugadaIa } from "./ajustes";
import { CLAVE_SENDA, inyectar, nueva, RAPIDO, SEMILLA, sendaCtx } from "./senda-fixtures";
import { empezarCon } from "./nueva-senda";

type Cell = readonly [number, number];
const REGLAS = rulesetById();
const tablero = (page: Page) => page.getByTestId("tablero");
const pronostico = (page: Page) => page.getByTestId("pronostico");

async function esperarMiTurno(page: Page, timeout = 30_000): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", { timeout });
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", { timeout });
}
const objetivos = async (page: Page): Promise<Cell[]> =>
  JSON.parse((await tablero(page).getAttribute("data-resaltados-objetivo")) ?? "[]") as Cell[];
const enviadas = async (page: Page): Promise<number> =>
  Number(await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"));

async function senalar(page: Page, c: Cell): Promise<void> {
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
  await page.mouse.move(p.x, p.y);
}

test.describe("Conjunto de reglas activo (DEC-096)", () => {
  test("TC-991 [error] una senda guardada con otro conjunto de reglas no se carga: aviso claro y el guardado no se toca", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // La misma senda, como la habría guardado el otro conjunto: sin etiqueta (v1) o con una etiqueta ajena.
    const propia = JSON.parse(serializeRun(nueva(SEMILLA))) as Record<string, unknown>;
    const ajena = { ...propia };
    if ("reglas" in ajena) delete ajena["reglas"];
    else ajena["reglas"] = "v2:000000000000";
    const texto = JSON.stringify(ajena);
    await inyectar(page, texto);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    const aviso = page.getByTestId("senda-guardado-invalido");
    await expect(aviso).toHaveAttribute("data-code", "REGLAS_DISTINTAS");
    await expect(aviso).toContainText("se jugaba con otras reglas de combate");
    await expect(page.getByTestId("senda-continuar")).toHaveCount(0);
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBe(texto);
    await evidencia(page, "aviso-reglas-distintas");
    // Se puede empezar otra senda, que ya es del conjunto activo.
    await page.getByTestId("senda-nueva").click();
    await empezarCon(page, ctx.config.companias[0]?.id ?? "");
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    const guardada = JSON.parse(
      (await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)) ?? "{}",
    ) as { reglas?: string };
    if (ctx.catalog.rules.reglas) expect(guardada.reglas).toMatch(/^v\d+:[0-9a-f]{12}$/);
    else expect(guardada.reglas).toBeUndefined();
    await evidencia(page, "senda-nueva-con-el-conjunto-activo");
  });

  test("TC-996 con el daño sin tiradas el pronóstico da una cifra exacta y PV de dos cifras", async ({
    page,
    evidencia,
  }) => {
    test.skip(
      !(REGLAS.piezas.d1 && REGLAS.piezas.d2 && REGLAS.piezas.d3),
      "solo con el núcleo del daño v2 activo",
    );
    test.setTimeout(120_000);
    await page.goto("/?modo=practica&semilla=7&ia=0&anim=0");
    let objetivo: Cell | undefined;
    for (let i = 0; i < 80 && !objetivo; i++) {
      await esperarMiTurno(page);
      const arma = page.locator('[data-testid^="accion-weapon."]').first();
      if ((await arma.count()) > 0 && (await arma.isEnabled())) {
        await arma.click();
        objetivo = (await objetivos(page))[0];
        if (objetivo) break;
        await arma.click();
      }
      const antes = await enviadas(page);
      await jugadaIa(page);
      await expect.poll(() => enviadas(page)).toBe(antes + 1);
    }
    if (!objetivo) throw new Error("ningún objetivo al alcance en 80 jugadas");
    await senalar(page, objetivo);
    await expect(pronostico(page)).toBeVisible();
    const min = Number(await pronostico(page).getAttribute("data-min"));
    const max = Number(await pronostico(page).getAttribute("data-max"));
    expect(min).toBe(max);
    expect(max).toBeGreaterThan(0);
    expect(max).toBeLessThan(1000);
    expect(Number(await pronostico(page).getAttribute("data-pv"))).toBeLessThan(1000);
    expect(["0.000", "1.000"]).toContain(await pronostico(page).getAttribute("data-critico"));
    if ((await pronostico(page).getAttribute("data-preparado")) === "") {
      // Bocadillo sencillo de la ola 1 (D-8): «Quita N PV», sin banda ni «lo normal».
      await expect(page.getByTestId("pronostico-dano")).toHaveText(`Quita ${max} PV`);
      await expect(page.getByTestId("pronostico-dano")).not.toContainText(/rango|entre|lo normal/);
      await expect(page.getByTestId("pronostico-acierto")).toHaveCount(0);
    }
    await evidencia(page, "pronostico-con-una-cifra");
  });
});
