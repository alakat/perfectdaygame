// EXP-CARTUCHO (DEC-086, DEC-087, DEC-090; DEC-066, DEC-079): la Experiencia ganada tras la batalla se VE. Fallo
// que reportó Miki el 2026-12-03 («la experiencia que ganan los personajes después del combate no se ve»): en la
// victoria del Cartucho, el «+N», el MVP y el «¡Ascenso!» flotaban sobre el sprite, pero la PNG (de pie sobre el aro,
// que la sube `pie` px por encima de su caja) se pintaba encima y los tapaba; el rótulo «Experiencia» y lo acumulado
// solo existían para el lector de pantalla. Estos casos comprueban la geometría real (nada del rótulo flotante queda
// bajo el sprite) y que el progreso hacia el rango siguiente está a la vista.
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA, tcDe } from "./evidence";
import {
  batallaTerminada,
  companiaLlena,
  continuar,
  inyectarBatalla,
  leerGuardado,
  sendaCtx,
} from "./senda-fixtures";
import type { RunState } from "../../packages/senda/src/index";

const CARGA = { timeout: 60_000 };
/** La compañía a 1 PV (malherida) en el despliegue de la primera parada. */
function malherida(run: RunState): RunState {
  if (run.pendiente?.fase !== "despliegue") return run;
  return {
    ...run,
    compania: run.compania.map((u) => ({ ...u, pv: 1 })),
    pendiente: { ...run.pendiente, malheridas: run.compania.map((u) => u.key) },
  };
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Evidencias en tests/evidence/<fecha>/EXP-ARTE/<TC>/ (captura de la ventana). */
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

async function quieto(page: Page): Promise<void> {
  await page.mouse.move(2, 2);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.waitForTimeout(150);
}

async function aTras(page: Page): Promise<void> {
  await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
  await page.getByTestId("nueva-partida").click();
  await expect(page.getByTestId("senda-tras")).toBeVisible();
}

/**
 * Lo que flota sobre cada unidad (`.cv-sobre`: «+N», MVP, «¡Ascenso!», motivo) no se solapa con su sprite: el borde
 * inferior de cada rótulo queda por encima del borde superior de la PNG, y el rótulo tiene tamaño real.
 */
async function rotulosSinTapar(lista: Locator): Promise<void> {
  const solapes = await lista.evaluateAll((lis) =>
    lis.flatMap((li) => {
      const img = li.querySelector(".c-sprite-img");
      if (!img) return [];
      const arriba = img.getBoundingClientRect().top;
      return [...li.querySelectorAll(".cv-sobre > *")].flatMap((r) => {
        const b = r.getBoundingClientRect();
        return b.height < 8 || b.bottom > arriba + 0.5
          ? [`${li.getAttribute("data-testid")} ${r.className}: ${b.bottom} > ${arriba}`]
          : [];
      });
    }),
  );
  expect(solapes).toEqual([]);
}

/** La compañía a `falta` de Experiencia del umbral de su rango siguiente (para forzar el ascenso). */
function cercaDelAscenso(falta: number) {
  return (run: RunState): RunState => {
    const umbrales = sendaCtx().config.experiencia.umbrales;
    return {
      ...run,
      compania: run.compania.map((u) => ({
        ...u,
        experiencia: Math.max(0, (umbrales[String(u.rank + 1)] ?? 0) - falta),
      })),
    };
  };
}

test.describe("EXP-CARTUCHO: la Experiencia ganada tras la batalla se ve", () => {
  test("TC-900 victoria: cada unidad que participó enseña su +N y su progreso, sin que el sprite los tape", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada && r.caidas.length === 0);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const exp = page.getByTestId("senda-tras-experiencia");
    // El rótulo de la sección está a la vista (no solo para el lector de pantalla).
    const rotulo = exp.getByTestId("senda-tras-exp-rotulo");
    await expect(rotulo).toBeVisible();
    await expect(rotulo).toContainText("Experiencia");
    expect((await rotulo.boundingBox())?.width ?? 0).toBeGreaterThan(60);
    const ganan = exp.locator('[data-testid^="senda-tras-exp-u"]');
    expect(await ganan.count()).toBeGreaterThan(0);
    for (const li of await ganan.all()) {
      const total = await li.getAttribute("data-total");
      const despues = await li.getAttribute("data-despues");
      const siguiente = await li.getAttribute("data-siguiente");
      await expect(li.locator(".cv-mas")).toHaveText(`+${total}`);
      // Lo acumulado frente al umbral del rango siguiente, a la vista bajo la barra (valores del núcleo).
      const progreso = li.getByTestId(/^senda-tras-exp-progreso-/);
      await expect(progreso).toBeVisible();
      await expect(progreso).toHaveText(siguiente ? `${despues}/${siguiente}` : `${despues}`);
    }
    await rotulosSinTapar(exp.locator("li.cv-unidad"));
    await quieto(page);
    await evidencia(page, "victoria-experiencia");
  });

  test("TC-901 victoria con subida de rango: «¡Ascenso!» visible sobre la unidad y, tras el botín, su ascenso", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada && r.caidas.length === 0, cercaDelAscenso(5));
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const exp = page.getByTestId("senda-tras-experiencia");
    const asciende = exp.locator('[data-testid^="senda-tras-asciende-"]');
    await expect(asciende.first()).toBeVisible();
    await rotulosSinTapar(exp.locator("li.cv-unidad"));
    await quieto(page);
    await evidencia(page, "victoria-ascenso");
    // Tras elegir el botín, el ascenso (elegir atributo) de la unidad que alcanzó el umbral.
    const g = await leerGuardado(page);
    const pb = g.pendiente;
    if (pb?.fase !== "botin") throw new Error("sin botín");
    const i = pb.opciones.findIndex((o) => o.disponible && !o.pideUnidad);
    await page.getByTestId(`senda-botin-${i}`).click();
    await page.getByTestId("senda-botin-continuar").click();
    await expect(page.getByTestId("senda-ascenso")).toBeVisible(CARGA);
    await quieto(page);
    await evidencia(page, "ascenso");
  });

  test("TC-902 [alternativo] la reserva no gana: motivo visible, su progreso y sin +N", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada, companiaLlena);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const exp = page.getByTestId("senda-tras-experiencia");
    const sin = exp.locator('[data-testid^="senda-tras-sin-exp-"]');
    expect(await sin.count()).toBeGreaterThan(0);
    for (const li of await sin.all()) {
      await expect(li.locator(".cv-mas")).toHaveCount(0);
      await expect(li.locator(".cv-motivo")).toBeVisible();
      await expect(li.getByTestId(/^senda-tras-exp-progreso-/)).toBeVisible();
    }
    await rotulosSinTapar(exp.locator("li.cv-unidad"));
    await quieto(page);
    await evidencia(page, "victoria-reserva");
  });

  test("TC-903 [alternativo] derrota: no hay Experiencia que enseñar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    // DEC-125 (ola 7): con el presupuesto rival de la senda larga la primera batalla con la compañía entera ya no se
    // pierde con ninguna semilla; se entra con la compañía malherida (a 1 PV), como en `derrotaSegura`.
    const b = batallaTerminada((r) => !r.ganada, malherida);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    await expect(page.getByTestId("senda-tras")).toHaveAttribute("data-ganada", "false");
    await expect(page.getByTestId("senda-tras-experiencia")).toHaveCount(0);
    await quieto(page);
    await evidencia(page, "derrota-sin-experiencia");
  });
});
