// Ola 3, carril C (R2, parte 2): despliegue manual y batalla retomable (DEC-054, DEC-059; HU-043). Las
// casillas válidas salen de `deployableCells` (la misma regla que valida el núcleo) y lo esperado del núcleo.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deployableCells } from "../../packages/protocol/src/index";
import type { RunState } from "../../packages/senda/src/index";
import type { Page } from "@playwright/test";
import { expect, FECHA, test } from "./evidence";
import {
  CLAVE_BATALLA,
  continuar,
  deNoche,
  inyectar,
  leerGuardado,
  sendaCtx,
  victoriaSegura,
} from "./senda-fixtures";

const CARGA = { timeout: 30_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Casillas de la zona de despliegue propia en el mapa de la batalla pendiente. */
function zona(run: RunState) {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  const ctx = sendaCtx();
  const map = ctx.maps.find((m) => m.id === p.mapId);
  if (!map) throw new Error("mapa desconocido");
  return { p, map, cells: deployableCells(ctx.catalog, map, "A") };
}

/** Registro de la batalla guardado por el cliente. */
async function registro(
  page: Page,
): Promise<{ paradaId: string; seed: number; eventos: unknown[] } | null> {
  const t = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_BATALLA);
  return t === null
    ? null
    : (JSON.parse(t) as { paradaId: string; seed: number; eventos: unknown[] });
}

/** Evidencia de datos (JSON) junto a las capturas del caso. */
function evidenciaDatos(tc: string, nombre: string, datos: unknown): void {
  const dir = join(ROOT, "tests/evidence", FECHA, tc);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, nombre), `${JSON.stringify(datos, null, 2)}\n`);
}

test.describe("La Senda R2: despliegue manual y batalla retomable", () => {
  test("TC-522 despliegue manual: las unidades empiezan la batalla en las casillas elegidas", async ({
    page,
    evidencia,
  }) => {
    const run = victoriaSegura();
    const { p, cells } = zona(run);
    const unidades = run.compania.slice(0, p.maximo).map((u) => u.key);
    // Las últimas casillas de la zona, en orden inverso (distintas de las del despliegue automático).
    const elegidas = [...cells].reverse().slice(0, unidades.length);
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-casillas")).toBeVisible();
    for (const [x, y] of cells)
      await expect(page.getByTestId(`senda-casilla-${x}-${y}`)).toHaveAttribute("data-zona", "A");
    await evidencia(page, "zona-de-despliegue");
    for (let i = 0; i < unidades.length; i++) {
      const [x, y] = elegidas[i] ?? [0, 0];
      await page.getByTestId(`senda-colocar-${unidades[i]}`).click();
      await page.getByTestId(`senda-casilla-${x}-${y}`).click();
      await expect(page.getByTestId(`senda-casilla-${x}-${y}`)).toHaveAttribute(
        "data-unidad",
        unidades[i] ?? "",
      );
    }
    await evidencia(page, "unidades-colocadas");
    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("senda-batalla")).toBeVisible(CARGA);
    const g = await leerGuardado(page);
    if (g.pendiente?.fase !== "batalla") throw new Error(`fase ${g.fase}`);
    expect(g.pendiente.desplegadas).toEqual(unidades);
    expect(g.pendiente.casillas.map((c) => [c[0], c[1]])).toEqual(
      elegidas.map((c) => [c[0], c[1]]),
    );
    await expect(page.getByTestId("turno")).toBeVisible(CARGA);
    await evidencia(page, "batalla-con-las-casillas-elegidas");
  });

  // EXP-CARTUCHO (carril B): fixme. Con la unidad señalada, su menú contextual (Intercambiar, Quitar…) queda encima
  // de la casilla de la zona que pulsa el test y Playwright no llega a ella; falta decidir si el menú se abre solo
  // con un segundo clic o se aparta de la zona. El rechazo de una casilla de fuera lo cubre TC-781.
  test.fixme("TC-523 [alternativo] una casilla fuera de la zona no se acepta y el despliegue automático sigue disponible", async ({
    page,
    evidencia,
  }) => {
    const run = victoriaSegura();
    const { map, cells } = zona(run);
    const dentro = new Set(cells.map(([x, y]) => `${x},${y}`));
    let fuera: readonly [number, number] | null = null;
    for (let y = 0; y < map.height && !fuera; y++)
      for (let x = 0; x < map.width && !fuera; x++) if (!dentro.has(`${x},${y}`)) fuera = [x, y];
    if (!fuera) throw new Error("todo el mapa es zona de despliegue");
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-colocar-u1").click();
    await page.getByTestId(`senda-casilla-${fuera[0]}-${fuera[1]}`).click();
    await expect(page.getByTestId("senda-casilla-rechazada")).toHaveAttribute(
      "data-casilla",
      `${fuera[0]},${fuera[1]}`,
    );
    await expect(page.getByTestId(`senda-casilla-${fuera[0]}-${fuera[1]}`)).toHaveAttribute(
      "data-unidad",
      "",
    );
    await expect(page.getByTestId("senda-colocar-u1")).toHaveAttribute("data-colocada", "");
    await evidencia(page, "casilla-fuera-de-la-zona-rechazada");
    // EXP-CARTUCHO: el tablero enseña el despliegue automático; mover una unidad fija a las demás donde el automático
    // las ponía (no queda incompleto) y «Automático» vuelve a él.
    const [x0, y0] = cells[0] ?? [0, 0];
    await page.getByTestId(`senda-casilla-${x0}-${y0}`).click();
    await expect(page.getByTestId("senda-colocar-u1")).not.toHaveAttribute("data-colocada", "");
    await expect(page.getByTestId("senda-despliegue-incompleto")).toHaveCount(0);
    await expect(page.getByTestId("senda-desplegar")).toBeEnabled();
    await page.getByTestId("senda-despliegue-automatico").click();
    await expect(page.getByTestId("senda-colocar-u1")).toHaveAttribute("data-colocada", "");
    await expect(page.getByTestId("senda-desplegar")).toBeEnabled();
    await evidencia(page, "vuelta-al-despliegue-automatico");
    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("senda-batalla")).toBeVisible(CARGA);
    expect((await leerGuardado(page)).fase).toBe("batalla");
  });

  test("TC-525 [alternativo] recargar a mitad de batalla la retoma en el mismo punto y con la misma luz", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const run = victoriaSegura(deNoche());
    const luz = run.pendiente?.fase === "despliegue" ? run.pendiente.luz : null;
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-desplegar").click();
    const turno = page.getByTestId("turno");
    await expect(turno).toHaveAttribute("data-mi-turno", "true", CARGA);
    // Dos activaciones propias terminadas: la IA rival juega entre medias.
    for (let k = 0; k < 2; k++) {
      await page.getByTestId("accion-terminar").click();
      await expect(turno).toHaveAttribute("data-mi-turno", "true", CARGA);
    }
    await expect.poll(async () => (await registro(page))?.eventos.length ?? 0).toBeGreaterThan(0);
    const antes = await registro(page);
    const relojAntes = await page.getByTestId("reloj").textContent();
    await expect(page.getByTestId("senda-batalla")).toHaveAttribute("data-luz", luz ?? "");
    await evidencia(page, "a-mitad-de-batalla");

    await page.reload();
    await page.getByTestId("senda-continuar").click();
    const b = page.getByTestId("senda-batalla");
    await expect(b).toHaveAttribute("data-retomada", "true", CARGA);
    await expect(b).toHaveAttribute("data-luz", luz ?? "");
    await expect(page.getByTestId("senda-batalla-retomada")).toBeVisible();
    await expect(turno).toHaveAttribute("data-mi-turno", "true", CARGA);
    await expect(page.getByTestId("reloj")).toHaveText(relojAntes ?? "");
    const despues = await registro(page);
    expect(despues?.eventos.length).toBe(antes?.eventos.length);
    expect(despues?.eventos).toEqual(antes?.eventos);
    await evidencia(page, "retomada-en-el-mismo-punto");
  });

  test("TC-526 [alternativo] un registro de otra parada no se retoma, y un almacenamiento lleno avisa y deja seguir jugando", async ({
    page,
    browser,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const run = victoriaSegura();
    const parada = run.pendiente?.fase === "despliegue" ? run.pendiente.paradaId : "";
    // Registro de otra parada inyectado: la batalla empieza de nuevo y la clave se rehace con la buena.
    await inyectar(page, run);
    await page.addInitScript(
      ([k, v]) => {
        if (window.localStorage.getItem(k) === null) window.localStorage.setItem(k, v);
      },
      [
        CLAVE_BATALLA,
        JSON.stringify({ paradaId: "a9e9p9", seed: 1, eventos: [{ type: "MatchStarted" }] }),
      ] as const,
    );
    await continuar(page);
    await page.getByTestId("senda-desplegar").click();
    const b = page.getByTestId("senda-batalla");
    await expect(b).toHaveAttribute("data-retomada", "false", CARGA);
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    // El registro ajeno se descarta al empezar; tras la primera actualización se guarda el de esta parada.
    expect((await registro(page))?.paradaId).not.toBe("a9e9p9");
    await page.getByTestId("accion-terminar").click();
    await expect.poll(async () => (await registro(page))?.paradaId).toBe(parada);
    await evidencia(page, "registro-ajeno-descartado");
    // Se juega hasta el final para medir el registro de una batalla entera.
    await page.getByTestId("ia-por-mi").check();
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
    const bytes = Number(await b.getAttribute("data-bytes"));
    expect(bytes).toBeGreaterThan(0);
    evidenciaDatos("TC-526", "tamano-del-registro.json", {
      paradaId: parada,
      bytes,
      megabytes: Math.round((bytes / 1_048_576) * 1000) / 1000,
      pasaDe1MB: bytes > 1_048_576,
    });
    await evidencia(page, "batalla-terminada-con-su-registro");

    // Almacenamiento que lanza al escribir el registro de la batalla: se avisa y se sigue jugando.
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await inyectar(p2, run);
    await p2.addInitScript((k) => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (clave: string, valor: string) {
        if (clave === k) throw new DOMException("cuota", "QuotaExceededError");
        original.call(this, clave, valor);
      };
    }, CLAVE_BATALLA);
    await continuar(p2);
    await p2.getByTestId("senda-desplegar").click();
    await expect(p2.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await p2.getByTestId("accion-terminar").click();
    await expect(p2.getByTestId("senda-batalla-sin-guardado")).toBeVisible(CARGA);
    expect(await p2.evaluate((k) => window.localStorage.getItem(k), CLAVE_BATALLA)).toBeNull();
    await evidencia(p2, "aviso-sin-guardar-la-batalla");
    await p2.getByTestId("ia-por-mi").check();
    await expect(p2.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
    await evidencia(p2, "la-batalla-sigue-hasta-el-final");
    await ctx2.close();
  });
});
