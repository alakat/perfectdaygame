// EXPERIMENTO EXP-ARTE, carril P (rama perfectday/exp-arte-pantallas; DEC-089, DEC-090): las pantallas React de La
// Senda con los assets de pixel art aprobados. Recorre cada pantalla con un guardado inyectado, comprueba que se
// pintan las PNG (sprites en su bando, aro de veteranía, iconos, escenas y objetos) y que, si los assets no cargan,
// queda el arte procedural de respaldo. Evidencias en tests/evidence/<fecha>/<TC>/.
import { test as base, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA, tcDe } from "./evidence";
import {
  batallaTerminada,
  companiaLlena,
  conMuerta,
  conPlazas,
  conPrimeraParada,
  continuar,
  enAscenso,
  enParada,
  inyectar,
  inyectarBatalla,
  jefeFinalGanado,
  marchar,
  nueva,
  RAPIDO,
} from "./senda-fixtures";
import type { RunState } from "../../packages/senda/src/index";
import { iaPorMi } from "./ajustes";
import { empezarCon } from "./nueva-senda";

const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Evidencias del experimento en tests/evidence/<fecha>/EXP-ARTE/<TC>/ (captura de la ventana: 1600×900). */
const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const dir = join(ROOT, "tests/evidence", FECHA, "EXP-ARTE", tcDe(testInfo.title));
    mkdirSync(dir, { recursive: true });
    await use(async (page, paso) => {
      const path = join(dir, `${paso}.png`);
      await page.screenshot({ path });
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

test.use({ viewport: { width: 1600, height: 900 } });

/** Quita el ratón de en medio y espera a que las imágenes del documento hayan cargado. */
async function quieto(page: Page): Promise<void> {
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.waitForTimeout(150);
}

/** Ninguna imagen de arte rota (cargada con ancho natural 0). */
async function sinImagenesRotas(page: Page): Promise<void> {
  const rotas = await page.evaluate(() =>
    [...document.images]
      .filter((i) => i.src.includes("/arte/") && i.complete && i.naturalWidth === 0)
      .map((i) => i.src),
  );
  expect(rotas).toEqual([]);
}

/** Senda con el mapa del acto `acto` a la vista (se da por vencido al jefe del acto anterior). */
function enActo(acto: number, base: RunState = nueva()): RunState {
  const jefe = Object.values(base.paradas).find((p) => p.tipo === "jefe" && p.acto === acto - 1);
  return jefe ? { ...base, visitadas: [jefe.id] } : base;
}

async function aTras(page: Page): Promise<void> {
  await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
  await page.getByTestId("nueva-partida").click();
  await expect(page.getByTestId("senda-tras")).toBeVisible();
}

test.describe("EXP-ARTE carril P: pantallas con los assets aprobados", () => {
  test("TC-870 portada con la escena, el logotipo y la compañía en el camino", async ({
    page,
    evidencia,
  }) => {
    // DEC-094: la escena de título nueva manda; esta escena (la anterior) queda de respaldo si falta.
    await page.route("**/arte/titulo/**", (r) => r.abort());
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toBeVisible();
    await expect(page.getByTestId("portada-escena")).toHaveAttribute(
      "data-escena",
      "escena-portada",
    );
    await expect(page.locator('[data-objeto="logo-perfectday"]')).toBeVisible();
    const sprites = page.locator('[data-testid="portada-escena"] .c-sprite--png');
    await expect(sprites.first()).toBeVisible();
    await expect(sprites.first()).toHaveAttribute("data-tela", "azul");
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "portada");
    await inyectar(page, marchar(nueva()));
    await page.goto("/");
    await expect(page.getByTestId("portada-continuar-senda")).toBeVisible();
    await quieto(page);
    await evidencia(page, "portada-continuar");
  });

  test("TC-871 elegir compañía: sprites PNG azules y proporcionados", async ({
    page,
    evidencia,
  }) => {
    await page.goto(`/?modo=senda&${RAPIDO}&semilla=438271`);
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId("senda-companias")).toBeVisible();
    const fila = page.getByTestId("senda-compania-retratos-guardia");
    await expect(fila.locator(".c-sprite--png").first()).toBeVisible();
    await expect(fila.locator(".c-sprite--png").first()).toHaveAttribute("data-tela", "azul");
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "elegir-compania");
  });

  for (const [acto, region] of [
    [1, "marca"],
    [2, "paso"],
    [3, "ciudadela"],
  ] as const)
    test(`TC-872 mapa de la senda con la escena de ${region}`, async ({ page, evidencia }) => {
      await inyectar(page, conPlazas(enActo(acto), 3));
      await continuar(page);
      await expect(page.getByTestId("senda-mapa")).toBeVisible();
      await expect(page.getByTestId("senda-mapa")).toHaveAttribute("data-acto", String(acto));
      await expect(page.locator(`[data-escena="escena-mapa-${region}"]`)).toHaveCount(1);
      await quieto(page);
      await sinImagenesRotas(page);
      await evidencia(page, `mapa-${region}`);
      if (acto !== 1) return;
      const elegible = page.locator('[data-testid^="senda-nodo-"][data-estado="elegible"]').first();
      await elegible.click();
      await expect(page.getByTestId("senda-marchar")).toBeVisible();
      await quieto(page);
      await evidencia(page, "mapa-parada");
    });

  test("TC-873 descanso y campamento: hoguera, tiendas y la compañía sentada", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, nueva());
    await continuar(page);
    await page.getByTestId("senda-descansar").click();
    await expect(page.getByTestId("senda-descansar-pantalla")).toBeVisible();
    const hoguera = page.getByTestId("senda-hoguera");
    await expect(hoguera.locator('[data-objeto="objeto-hoguera"]')).toBeVisible();
    await expect(hoguera.locator('[data-objeto="objeto-tienda"]').first()).toBeVisible();
    await expect(hoguera.locator('.c-sprite[data-pose="sentado"]').first()).toBeVisible();
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "descanso");
  });

  test("TC-873 campamento con la compañía llena sentada", async ({ page, evidencia }) => {
    const run = enParada("campamento", companiaLlena());
    await inyectar(page, { ...run, provisiones: Math.max(run.provisiones, 150) });
    await continuar(page);
    await expect(page.getByTestId("senda-campamento")).toBeVisible();
    await expect(page.locator('.c-sprite[data-pose="sentado"]')).toHaveCount(
      Math.min(run.compania.length, 10),
    );
    await quieto(page);
    await evidencia(page, "campamento-compania-llena");
  });

  test("TC-874 mercado con el puesto y el mercader", async ({ page, evidencia }) => {
    const run = enParada("mercado", nueva());
    await inyectar(page, { ...run, provisiones: Math.max(run.provisiones, 200) });
    await continuar(page);
    await expect(page.getByTestId("senda-mercado")).toBeVisible();
    await expect(page.locator('[data-objeto="objeto-puesto-mercado"]')).toBeVisible();
    await expect(page.locator('[data-objeto="sprite-mercader"]')).toBeVisible();
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "mercado");
  });

  test("TC-875 victoria y botín: compañía proporcionada, aros y cofre", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada && r.caidas.length > 0);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const exp = page.getByTestId("senda-tras-experiencia");
    await expect(exp.locator(".c-sprite--png[data-rango]").first()).toBeVisible();
    await expect(page.locator('[data-objeto="objeto-cofre-cerrado"]')).toBeVisible();
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "victoria-botin");
    await page.getByTestId("senda-botin-0").click();
    await expect(page.locator('[data-objeto="objeto-cofre-abierto"]')).toBeVisible();
    await quieto(page);
    await evidencia(page, "botin-elegido");
  });

  test("TC-876 victoria con la compañía completa: proporciones entre minis", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada, companiaLlena);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const sprites = page.getByTestId("senda-tras-experiencia").locator(".c-sprite-img");
    await expect(sprites.first()).toBeVisible();
    // Proporcional: las minis no miden todas lo mismo (alto_final).
    const altos = await sprites.evaluateAll((l) => l.map((e) => (e as HTMLImageElement).height));
    expect(new Set(altos).size).toBeGreaterThan(1);
    await quieto(page);
    await evidencia(page, "victoria-muchas");
  });

  test("TC-877 ascenso: sprite grande con el aro del rango nuevo", async ({ page, evidencia }) => {
    await inyectar(page, enAscenso());
    await continuar(page);
    await expect(page.getByTestId("senda-ascenso")).toBeVisible();
    const grande = page.locator(".ca-sprite-grande");
    await expect(grande).toHaveClass(/c-sprite--png/);
    const rango = await page.getByTestId("senda-ascenso").getAttribute("data-rango-nuevo");
    await expect(grande).toHaveAttribute("data-rango", rango ?? "");
    await page.getByTestId("senda-ascenso-eleccion").locator("button[data-valor]").first().click();
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "ascenso");
  });

  test("TC-878 ficha de unidad de la compañía con aro de veteranía", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, conPlazas(nueva(), 3));
    await continuar(page);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await page.getByTestId("senda-compania-abrir").click();
    await page.locator('[data-testid^="senda-ficha-abrir-"]').first().click();
    const identidad = page.getByTestId("senda-ficha-identidad");
    await expect(identidad.locator(".c-sprite--png[data-rango]")).toBeVisible();
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "ficha");
  });

  test("TC-879 fin de la senda: victoria con pedestal, estandarte y escena del alba", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = jefeFinalGanado(false);
    await inyectarBatalla(page, b);
    await continuar(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
    await page.getByTestId("nueva-partida").click();
    await page.getByTestId("senda-tras-continuar").click();
    await expect(page.getByTestId("senda-fin")).toBeVisible(CARGA);
    await expect(page.locator('[data-escena="escena-fin-victoria"]')).toHaveCount(1);
    await expect(page.locator('[data-objeto="objeto-pedestal-mvp"]')).toBeVisible();
    await expect(page.locator('[data-objeto="objeto-estandarte-victoria"]')).toBeVisible();
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "fin-victoria");
  });

  test("TC-880 fin de la senda: abandono con caído, lápida y escena de derrota", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, conMuerta(marchar(nueva())));
    await continuar(page);
    await page.getByTestId("senda-abandonar").click();
    await page.getByTestId("senda-abandonar-confirmar").click();
    await expect(page.getByTestId("senda-fin")).toBeVisible();
    await expect(page.locator('[data-escena="escena-fin-derrota"]')).toHaveCount(1);
    await expect(page.locator('[data-objeto="objeto-lapida"]').first()).toBeVisible();
    await expect(page.getByTestId("senda-fin-muerta-u1")).toContainText("Aquí yace");
    await quieto(page);
    await evidencia(page, "fin-caido");
  });

  test("TC-881 iconos de interfaz en PNG y ninguno sin resolver en las pantallas", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, conPlazas(nueva(), 3));
    await continuar(page);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await quieto(page);
    const genericos = await page.locator('.pd-icono[data-generico="true"]').count();
    expect(genericos).toBe(0);
    expect(await page.locator(".pd-icono--png").count()).toBeGreaterThan(5);
    await evidencia(page, "iconos-mapa");
  });

  test("TC-882 despliegue con sprites PNG: compañía azul y rival rojo", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, conPlazas(marchar(conPrimeraParada("batalla", nueva())), 3));
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    // DEC-121 (ola 5): la cabecera lleva el sprite de cada unidad, oculto fuera de la batalla; se busca uno visible.
    await expect(
      page.locator('.c-sprite--png[data-tela="rojo"]').filter({ visible: true }).first(),
    ).toBeVisible();
    await expect(
      page.locator('.c-sprite--png[data-tela="azul"]').filter({ visible: true }).first(),
    ).toBeVisible();
    await quieto(page);
    await sinImagenesRotas(page);
    await evidencia(page, "despliegue");
  });

  test("TC-883 respaldo: si los assets no cargan queda el arte procedural, sin huecos", async ({
    page,
    evidencia,
  }) => {
    await page.route("**/arte/**", (r) => r.abort());
    await inyectar(page, nueva());
    await continuar(page);
    await page.getByTestId("senda-descansar").click();
    await expect(page.getByTestId("senda-descansar-pantalla")).toBeVisible();
    // Sprites: el lienzo procedural; iconos: el SVG; hoguera: la procedural.
    // DEC-121: el primero puede ser el sprite oculto de la cabecera (solo se ve en la batalla); se busca uno visible.
    await expect(
      page.locator(".c-sprite--procedural canvas").filter({ visible: true }).first(),
    ).toBeVisible();
    await expect(page.locator(".c-sprite--png")).toHaveCount(0);
    await expect(page.locator(".pd-icono svg").first()).toBeVisible();
    await expect(page.locator(".pd-icono--png")).toHaveCount(0);
    await expect(page.locator(".cd-fuego")).toBeVisible();
    await quieto(page);
    await evidencia(page, "descanso-sin-assets");
    await page.goto("/");
    await expect(page.getByTestId("inicio")).toBeVisible();
    await expect(page.locator(".portada-logo-titulo")).toBeVisible();
    await expect(page.locator(".portada-diorama")).toBeVisible();
    await quieto(page);
    await evidencia(page, "portada-sin-assets");
  });

  test("TC-884 recorrido real de una senda con los assets, sin guardados inyectados", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(300_000);
    const rotas: string[] = [];
    page.on("response", (r) => {
      if (r.url().includes("/arte/") && r.status() >= 400) rotas.push(r.url());
    });
    // Portada → La Senda (con la crónica completa para ver todas las compañías).
    await page.addInitScript(() => window.localStorage.clear());
    await page.goto(`/?${RAPIDO}`);
    await expect(page.getByTestId("inicio")).toBeVisible();
    await quieto(page);
    await evidencia(page, "01-portada");
    await page.goto(`/?modo=senda&semilla=20261119&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId("senda-companias")).toBeVisible();
    await quieto(page);
    await evidencia(page, "02-compania");
    await empezarCon(page, "guardia");
    // Mapa → marchar a la primera parada elegible.
    await expect(page.getByTestId("senda-mapa")).toBeVisible(CARGA);
    await quieto(page);
    await evidencia(page, "03-mapa");
    const elegible = page.locator(
      '[data-testid^="senda-nodo-"][data-estado="elegible"][data-tipo="batalla"]',
    );
    await elegible.first().click();
    await quieto(page);
    await evidencia(page, "04-mapa-parada");
    await page.getByTestId("senda-marchar").click();
    // Despliegue → combate jugado por la IA.
    await expect(page.getByTestId("senda-despliegue")).toBeVisible(CARGA);
    await quieto(page);
    await evidencia(page, "05-despliegue");
    await page.getByTestId("senda-desplegar").click();
    const fin = page.getByTestId("fin-partida");
    await expect(
      page
        .locator('[data-testid="turno"][data-mi-turno="true"], [data-testid="fin-partida"]')
        .first(),
    ).toBeVisible(CARGA);
    await quieto(page);
    await evidencia(page, "06-combate");
    if (!(await fin.isVisible())) await iaPorMi(page).catch(() => undefined);
    await expect(fin).toBeVisible({ timeout: 200_000 });
    await quieto(page);
    await evidencia(page, "07-fin-de-la-batalla");
    await page.getByTestId("nueva-partida").click();
    const tras = page.getByTestId("senda-tras");
    await expect(tras).toBeVisible(CARGA);
    await quieto(page);
    await evidencia(page, "08-tras-la-batalla");
    const ganada = (await tras.getAttribute("data-ganada")) === "true";
    if (ganada) {
      // Botín: la primera carta (y su primera unidad si la pide).
      await page.getByTestId("senda-botin-0").click();
      const unidad = page.locator('[data-testid^="senda-botin-unidad-"]');
      if (await unidad.count()) await unidad.first().click();
      await quieto(page);
      await evidencia(page, "09-botin-elegido");
      await page.getByTestId("senda-botin-continuar").click();
      // Si alguien asciende, se elige la primera opción hasta volver al mapa.
      for (let i = 0; i < 6 && (await page.getByTestId("senda-ascenso").count()); i++) {
        await page
          .getByTestId("senda-ascenso-eleccion")
          .locator("button[data-valor]")
          .first()
          .click();
        if (i === 0) {
          await quieto(page);
          await evidencia(page, "09b-ascenso");
        }
        await page.getByTestId("senda-ascenso-confirmar").click();
      }
      await expect(page.getByTestId("senda-mapa")).toBeVisible(CARGA);
      await quieto(page);
      await evidencia(page, "10-mapa-tras-la-batalla");
      // Descanso desde el mapa.
      await page.getByTestId("senda-descansar").click();
      await expect(page.getByTestId("senda-descansar-pantalla")).toBeVisible();
      await quieto(page);
      await evidencia(page, "11-descanso");
      await page.getByTestId("senda-descansar-volver").click();
      // Reliquias (inventario).
      await page.getByTestId("senda-abrir-inventario").click();
      await expect(page.getByTestId("senda-inventario")).toBeVisible();
      await quieto(page);
      await evidencia(page, "12-reliquias");
      await page.keyboard.press("Escape");
      // Abandonar → fin de la senda.
      await page.getByTestId("senda-abandonar").click();
      await page.getByTestId("senda-abandonar-confirmar").click();
    } else {
      const seguir = page.getByTestId("senda-tras-continuar");
      if (await seguir.count()) await seguir.click();
    }
    await expect(page.getByTestId("senda-fin")).toBeVisible(CARGA);
    await quieto(page);
    await evidencia(page, "13-fin");
    await sinImagenesRotas(page);
    expect(rotas).toEqual([]);
  });
});
