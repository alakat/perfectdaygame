// Ola 4, A-21 (DEC-114 propuesta): el reto diario explica cómo se puntúa y desglosa los puntos del intento.
// A-23 (DEC-115 propuesta): un puzle fallado dice por qué y quién sigue en pie, por su nombre. TC-1144..TC-1146.
import type { Page } from "@playwright/test";
import { PUNTOS } from "../../apps/client/src/game/dailyChallenge";
import { iaPorMi } from "./ajustes";
import { PANTALLAS, expect, quieto, test } from "./ola4";
import { abrirReto } from "./portada";

const RAPIDO = "anim=0&ia=0";
const CARGA = { timeout: 60_000 };
const DIA = "2026-11-20";

async function esperarMiTurno(page: Page, modo: string): Promise<void> {
  await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", modo, CARGA);
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
}

test.describe("Ola 4 · A-21 reto diario y A-23 puzles", () => {
  for (const tam of PANTALLAS)
    test(`TC-1144 la ventana del reto dice cómo se puntúa con las cifras de PUNTOS (${tam.width}×${tam.height})`, async ({
      page,
      evidencia,
    }) => {
      await page.setViewportSize(tam);
      await page.goto(`/?dia=${DIA}&${RAPIDO}`);
      await abrirReto(page);
      const reglas = page.getByTestId("reto-reglas");
      await expect(reglas).toBeVisible();
      for (const n of [PUNTOS.victoria, PUNTOS.porSuperviviente, PUNTOS.porBajaEnDerrota])
        await expect(reglas).toContainText(String(n));
      await quieto(page);
      await evidencia(page, `reto-como-se-puntua-${tam.width}`);
    });

  test("TC-1145 el resultado del reto desglosa los puntos y las líneas suman el total", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(PANTALLAS[0]);
    await page.goto(`/?modo=reto&dia=${DIA}&${RAPIDO}`);
    await esperarMiTurno(page, "reto");
    await iaPorMi(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
    const resultado = page.getByTestId("reto-resultado");
    const total = Number(await resultado.getAttribute("data-puntos"));
    const desglose = page.getByTestId("reto-desglose");
    await expect(desglose).toBeVisible();
    const lineas = await desglose.locator("tbody td").allTextContents();
    expect(lineas.length).toBeGreaterThan(0);
    expect(lineas.reduce((s, t) => s + Number(t.replace("+", "")), 0)).toBe(total);
    await desglose.scrollIntoViewIfNeeded();
    await quieto(page);
    await evidencia(page, "reto-desglose");
  });

  for (const tam of PANTALLAS)
    test(`TC-1146 [error] puzle fallado: dice por qué y quién sigue en pie, por su nombre (${tam.width}×${tam.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(tam);
      await page.goto(`/?modo=puzle&id=alcance&${RAPIDO}`);
      await esperarMiTurno(page, "puzle");
      await expect(page.getByTestId("puzle-cabecera")).not.toContainText(/\bB\d\b/);
      await page.getByTestId("accion-terminar").click();
      const resultado = page.getByTestId("puzle-resultado");
      await expect(resultado).toHaveAttribute("data-resultado", "fallado", CARGA);
      const motivo = page.getByTestId("puzle-motivo");
      await expect(motivo).toBeVisible();
      await expect(motivo).toContainText(/Sigue en pie: .+ \(\d+ de \d+ PV\)/);
      await expect(motivo).not.toContainText(/\bB\d\b/);
      await quieto(page);
      await evidencia(page, `puzle-motivo-${tam.width}`);
    });
});
