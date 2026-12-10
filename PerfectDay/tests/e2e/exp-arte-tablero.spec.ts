// EXP-ARTE, carril T (DEC-086, DEC-087, DEC-089, DEC-090): el tablero isométrico de combate y de despliegue pintado
// con los assets de pixel art aprobados: sprite PNG por bando, aro de veteranía por rango, suelo de losetas, cortado
// y obstáculos de la región (La Marca, El Paso, La Ciudadela), con respaldo procedural si una textura no carga.
// Evidencias en tests/evidence/<fecha>/EXP-ARTE/<TC>/.
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { RunState } from "@perfectday/senda";
import { FECHA } from "./evidence";
import {
  conPlazas,
  conPrimeraParada,
  continuar,
  desplegarTodas,
  inyectar,
  marchar,
  nueva,
} from "./senda-fixtures";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CARGA = { timeout: 60_000 };

interface Arte {
  readonly region: string;
  readonly unidades: Readonly<Record<string, { sprite: string | null; aro: string | null }>>;
  readonly obstaculos: readonly (string | null)[];
  readonly fallidas: readonly string[];
  readonly tapadas: readonly string[];
  readonly translucidos: number;
}

async function foto(page: Page, tc: string, nombre: string): Promise<void> {
  const dir = join(ROOT, "tests/evidence", FECHA, "EXP-ARTE", tc);
  mkdirSync(dir, { recursive: true });
  await page.mouse.move(2, 2);
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(dir, `${nombre}.png`) });
}

async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
}

const arte = (page: Page) =>
  page.evaluate(() => (window as unknown as { __pdArte?: () => Arte }).__pdArte?.() ?? null);

async function acercar(page: Page, veces: number): Promise<void> {
  for (let i = 0; i < veces; i++) await page.getByTestId("camara-acercar").click();
}

/** La compañía con rangos variados (1 a 6) para ver la escalera de aros en el tablero (dato de prueba). */
function conRangos(run: RunState): RunState {
  return { ...run, compania: run.compania.map((u, i) => ({ ...u, rank: (i % 6) + 1 })) };
}

/** Fuerza el acto de la parada en curso (solo cambia la región con que se viste el tablero). */
function enActo(run: RunState, acto: number): RunState {
  const id = run.pendiente && "paradaId" in run.pendiente ? run.pendiente.paradaId : null;
  const p = id ? run.paradas[id] : undefined;
  if (!id || !p) throw new Error("sin parada en curso");
  return { ...run, paradas: { ...run.paradas, [id]: { ...p, acto } } };
}

test.describe("EXP-ARTE tablero con los assets aprobados", () => {
  for (const [tc, region] of [
    ["TC-850", "marca"],
    ["TC-851", "paso"],
    ["TC-852", "ciudadela"],
  ] as const) {
    test(`${tc} partida normal en ${region}: sprites por bando, aros, suelo, cortado y obstáculos`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 1600, height: 900 });
      await page.goto(
        `/?modo=practica&semilla=7&anim=0&ia=40&ejercito=soldier,goliath,archer,mage&region=${region}`,
      );
      await listo(page);
      const a = await arte(page);
      expect(a?.region).toBe(region);
      expect(a?.fallidas).toEqual([]);
      const unidades = Object.entries(a?.unidades ?? {});
      expect(unidades.length).toBe(8);
      for (const [id, u] of unidades) {
        // Lado A azul, lado B rojo (DEC-089); rango 1 en partida normal → aro de hierro (DEC-090).
        expect(u.sprite).toMatch(id.startsWith("A") ? /:azul$/ : /:rojo$/);
        expect(u.aro).toBe("aro-rango-1");
      }
      expect(a?.obstaculos.length).toBeGreaterThan(0);
      for (const o of a?.obstaculos ?? []) expect(o).toMatch(new RegExp(`^obstaculo-${region}-`));
      await foto(page, tc, `01-${region}-encuadre`);
      await acercar(page, 3);
      await foto(page, tc, `02-${region}-zoom`);
    });
  }

  test("TC-853 La Senda, combate en La Marca: región del acto, aros por rango y volumen de los árboles", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1600, height: 900 });
    await inyectar(page, desplegarTodas(marchar(conPrimeraParada("batalla", conRangos(nueva())))));
    await page.goto("/?modo=senda&anim=0&ia=40");
    await page.getByTestId("senda-continuar").click();
    await listo(page);
    const a = await arte(page);
    expect(a?.region).toBe("marca");
    expect(a?.fallidas).toEqual([]);
    const aros = Object.entries(a?.unidades ?? {})
      .filter(([id]) => id.startsWith("A"))
      .map(([, u]) => u.aro);
    // La compañía lleva rangos 1, 2, 3… → aros distintos.
    expect(new Set(aros).size).toBeGreaterThan(1);
    for (const [id, u] of Object.entries(a?.unidades ?? {}))
      expect(u.sprite).toMatch(id.startsWith("A") ? /:azul$/ : /:rojo$/);
    await foto(page, "TC-853", "01-senda-marca-encuadre");
    await acercar(page, 3);
    await foto(page, "TC-853", "02-senda-marca-zoom");
  });

  for (const [tc, acto, region] of [
    ["TC-854", 2, "paso"],
    ["TC-855", 3, "ciudadela"],
  ] as const) {
    test(`${tc} La Senda, combate en el acto ${acto}: el tablero se viste de ${region}`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: 1600, height: 900 });
      const run = enActo(
        desplegarTodas(marchar(conPrimeraParada("batalla", conRangos(nueva())))),
        acto,
      );
      await inyectar(page, run);
      await page.goto("/?modo=senda&anim=0&ia=40");
      await page.getByTestId("senda-continuar").click();
      await listo(page);
      const a = await arte(page);
      expect(a?.region).toBe(region);
      expect(a?.fallidas).toEqual([]);
      for (const o of a?.obstaculos ?? []) expect(o).toMatch(new RegExp(`^obstaculo-${region}-`));
      await foto(page, tc, `01-senda-${region}-encuadre`);
      await acercar(page, 3);
      await foto(page, tc, `02-senda-${region}-zoom`);
    });
  }

  test("TC-856 respaldo: si una textura no carga, esa pieza se pinta en procedural y el resto con assets", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1600, height: 900 });
    // Fallan el sprite del Soldado azul, el suelo «a» de La Marca y la roca de La Marca.
    await page.route(
      /arte\/(sprites\/sprite-soldado-azul|mundo\/loseta-marca-suelo-a-rombo|mundo\/obstaculo-marca-roca)\.png/,
      (r) => r.abort(),
    );
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40&ejercito=soldier,goliath,archer,mage");
    await listo(page);
    // La escena crea las fichas al terminar la precarga (DEC-089), que con la máquina cargada puede acabar después
    // de `listo`: se espera a que estén las fichas y registradas las tres texturas fallidas.
    const FALLIDAS = ["sprite-soldado:azul", "loseta-marca-suelo-a:rombo", "obstaculo-marca-roca"];
    await expect
      .poll(async () => {
        const x = await arte(page);
        return !!x?.unidades.A1 && FALLIDAS.every((f) => x.fallidas.includes(f));
      }, CARGA)
      .toBe(true);
    const a = await arte(page);
    expect(a?.fallidas).toEqual(
      expect.arrayContaining([
        "sprite-soldado:azul",
        "loseta-marca-suelo-a:rombo",
        "obstaculo-marca-roca",
      ]),
    );
    expect(a?.unidades.A1?.sprite).toBeNull(); // Soldado azul → receta procedural
    expect(a?.unidades.B1?.sprite).toBe("sprite-soldado:rojo");
    expect(a?.unidades.A2?.sprite).toBe("sprite-goliat:azul");
    for (const o of a?.obstaculos ?? []) expect(o).toBeNull(); // rocas procedurales
    await foto(page, "TC-856", "01-respaldo-procedural");
    await acercar(page, 3);
    await foto(page, "TC-856", "02-respaldo-procedural-zoom");
  });

  for (const [tc, acto, region] of [
    ["TC-857", 1, "marca"],
    ["TC-858", 3, "ciudadela"],
  ] as const) {
    test(`${tc} despliegue de La Senda en ${region}: losetas, cortado, obstáculos con volumen, sprites y aros`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 1600, height: 900 });
      const run = enActo(
        conPlazas(marchar(conPrimeraParada("batalla", conRangos(nueva()))), 4),
        acto,
      );
      await inyectar(page, run);
      await continuar(page);
      const tablero = page.getByTestId("senda-casillas");
      await expect(tablero).toHaveAttribute("data-arte", "true", CARGA);
      await expect(tablero).toHaveAttribute("data-region", region);
      // Sprites PNG por bando (azul la compañía, rojo el rival) y aros por rango.
      await expect(page.locator(".cdp-pieza--compania .cdp-arte-sprite").first()).toHaveAttribute(
        "src",
        /-azul\.png$/,
      );
      await expect(page.locator(".cdp-pieza--rival .cdp-arte-sprite").first()).toHaveAttribute(
        "src",
        /-rojo\.png$/,
      );
      expect(await page.locator(".cdp-pieza--compania .cdp-aro").count()).toBeGreaterThan(0);
      const obst = page.locator(".cdp-obstaculo");
      expect(await obst.count()).toBeGreaterThan(0);
      await expect(obst.first()).toHaveAttribute(
        "data-obstaculo",
        new RegExp(`^obstaculo-${region}-`),
      );
      // Todas las imágenes del tablero han cargado (ninguna rota).
      const rotas = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLImageElement>(".cdp-mundo img")]
          .filter((i) => i.complete && i.naturalWidth === 0)
          .map((i) => i.src),
      );
      expect(rotas).toEqual([]);
      await foto(page, tc, `01-despliegue-${region}`);
      const pieza = page.locator('[data-testid^="senda-colocar-"]').first();
      await pieza.click();
      await foto(page, tc, `02-despliegue-${region}-seleccion`);
      await page.getByRole("button", { name: "Acercar" }).click();
      await page.getByRole("button", { name: "Acercar" }).click();
      await foto(page, tc, `03-despliegue-${region}-zoom`);
    });
  }

  test("TC-859 un árbol delante de una unidad solo le tapa la parte baja: ni se aclara ni hace falta silueta", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1600, height: 900 });
    await inyectar(page, conPlazas(marchar(conPrimeraParada("batalla", nueva())), 3));
    await continuar(page);
    await expect(page.getByTestId("senda-casillas")).toHaveAttribute("data-arte", "true", CARGA);
    // Casilla de la zona propia con un árbol justo delante (la casilla x+1, y+1 queda debajo en pantalla).
    const zona = await page
      .locator('[data-testid^="senda-casilla-"][data-zona="A"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute("data-testid") ?? ""));
    const arboles = new Set(
      await page
        .locator('.cdp-obstaculo[data-obstaculo$="-alto"]')
        .evaluateAll((els) => els.map((e) => e.getAttribute("data-casilla") ?? "")),
    );
    const destino = zona
      .map((t) => t.replace("senda-casilla-", "").split("-").map(Number) as [number, number])
      .find(([x, y]) => arboles.has(`${x + 1},${y + 1}`));
    expect(destino).toBeDefined();
    const [x, y] = destino as [number, number];
    await page.locator('[data-testid^="senda-colocar-"]').first().click();
    await page.getByTestId(`senda-casilla-${x}-${y}`).click({ force: true });
    // DEC-091 (petición de Miki): el árbol, a 0,6, solo tapa la parte baja de la unidad de detrás; no
    // llega al umbral de «tapada», así que ni se aclara ni hace falta silueta.
    await expect(page.locator(`[data-testid="senda-casilla-${x}-${y}"]`)).toBeVisible();
    await expect(page.locator(".cdp-silueta")).toHaveCount(0);
    await expect(
      page.locator(`.cdp-obstaculo--tapa[data-casilla="${x + 1},${y + 1}"]`),
    ).toHaveCount(0);
    await foto(page, "TC-859", "01-despliegue-tapada");
    await page.getByRole("button", { name: "Acercar" }).click();
    await page.getByRole("button", { name: "Acercar" }).click();
    await foto(page, "TC-859", "02-despliegue-tapada-zoom");
    // En el combate (Phaser): la misma unidad empieza detrás del árbol y tampoco cuenta como tapada.
    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("turno")).toBeVisible(CARGA);
    await expect.poll(async () => (await arte(page)) !== undefined, CARGA).toBe(true);
    expect((await arte(page))?.tapadas.length ?? -1).toBe(0);
    await foto(page, "TC-859", "03-combate-tapada");
    await acercar(page, 3);
    await foto(page, "TC-859", "04-combate-tapada-zoom");
  });
});
