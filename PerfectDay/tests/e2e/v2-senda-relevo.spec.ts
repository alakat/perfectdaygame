// La Senda v2, carril C (R2, C2-05): relevo entre asaltos y batalla retomable por asalto (BRIEF-C, reglas cerradas
// 9 y 10). Ganar un asalto que no es el último lleva a la misma pantalla de despliegue con `pendiente.asalto > 1` y
// las caídas en `pendiente.bloqueadas`; el registro de la batalla guarda el asalto y, si no coincide, se descarta.
import type { Page } from "@playwright/test";
import { battleSetup } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  CLAVE_BATALLA,
  continuar,
  desplegarTodas,
  enRelevo,
  inyectar,
  inyectarBatalla,
  leerGuardado,
  primerAsaltoGanado,
  reemplazarBatalla,
  sendaCtx,
} from "./senda-fixtures";

const CARGA = { timeout: 30_000 };

async function registro(page: Page): Promise<{ paradaId: string; asalto: number } | null> {
  const t = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_BATALLA);
  return t === null ? null : (JSON.parse(t) as { paradaId: string; asalto: number });
}

test.describe("La Senda v2: relevo y batalla retomable por asalto", () => {
  test("TC-722 ganar el primer asalto lleva al relevo con las caídas bloqueadas", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const b = primerAsaltoGanado();
    await inyectarBatalla(page, b);
    await continuar(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
    await expect(page.getByTestId("fin-partida")).toHaveAttribute("data-ganador", "A");
    await evidencia(page, "primer-asalto-ganado");
    await page.getByTestId("nueva-partida").click();
    // Sin «Tras la batalla»: la misma pantalla de despliegue, en modo relevo.
    await expect(page.getByTestId("senda-tras")).toHaveCount(0);
    const previa = page.getByTestId("senda-despliegue");
    await expect(previa).toHaveAttribute("data-asalto", "2");
    await expect(previa).toHaveAttribute("data-relevo", "true");
    await expect(page.getByTestId("asalto-2")).toContainText("relevo");
    await expect(page.getByTestId("senda-asalto-ganado")).toContainText("Asalto 1 ganado");
    const g = await leerGuardado(page);
    if (g.pendiente?.fase !== "despliegue") throw new Error(`fase ${g.fase}`);
    expect([...g.pendiente.bloqueadas].sort()).toEqual([...b.caidas].sort());
    for (const k of b.caidas) {
      await expect(page.getByTestId(`senda-despliegue-${k}`)).toHaveAttribute(
        "data-estado",
        "bloqueada",
      );
      await expect(page.getByTestId(`senda-desplegar-${k}`)).toBeDisabled();
      await expect(page.getByTestId(`senda-despliegue-estado-${k}`)).toContainText("no vuelve");
    }
    // El rival enseña ya el asalto 2 resaltado.
    await expect(page.getByTestId("senda-previa-asaltos-2")).toHaveClass(/senda-asalto--actual/);
    await evidencia(page, "relevo");
  });

  test("TC-723 recargar a mitad del segundo asalto lo retoma en el mismo punto", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await inyectar(page, enRelevo());
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue")).toHaveAttribute("data-asalto", "2");
    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("senda-batalla-rival")).toContainText("asalto 2 de 2", CARGA);
    const turno = page.getByTestId("turno");
    await expect(turno).toHaveAttribute("data-mi-turno", "true", CARGA);
    await page.getByTestId("accion-terminar").click();
    await expect(turno).toHaveAttribute("data-mi-turno", "true", CARGA);
    await expect.poll(async () => (await registro(page))?.asalto).toBe(2);
    const reloj = await page.getByTestId("reloj").textContent();
    await evidencia(page, "a-mitad-del-asalto-2");
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-batalla")).toHaveAttribute("data-retomada", "true", CARGA);
    await expect(page.getByTestId("senda-batalla-rival")).toContainText("asalto 2 de 2");
    await expect(page.getByTestId("reloj")).toHaveText(reloj ?? "");
    await evidencia(page, "asalto-2-retomado");
  });

  test("TC-724 [alternativo] una unidad bloqueada no se puede elegir y un registro de otro asalto se descarta", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const ctx = sendaCtx();
    const relevo = enRelevo();
    const p = relevo.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${relevo.fase}`);
    const bloqueada = p.bloqueadas[0];
    if (!bloqueada) throw new Error("sin bloqueadas");
    await inyectar(page, relevo);
    await continuar(page);
    const casilla = page.getByTestId(`senda-desplegar-${bloqueada}`);
    await expect(casilla).toBeDisabled();
    await expect(casilla).not.toBeChecked();
    await page.getByTestId(`senda-despliegue-${bloqueada}`).click({ force: true });
    await expect(casilla).not.toBeChecked();
    await expect(page.getByTestId("senda-despliegue-contador")).toHaveAttribute(
      "data-maximo",
      String(p.maximo),
    );
    await evidencia(page, "unidad-bloqueada");

    // Registro de la misma parada y semilla pero del asalto 1: no se retoma.
    const enBatalla = desplegarTodas(relevo);
    const setup = battleSetup(ctx, enBatalla);
    await reemplazarBatalla(page, {
      run: enBatalla,
      registro: JSON.stringify({
        paradaId: setup.paradaId,
        asalto: 1,
        seed: setup.seed,
        eventos: [{ type: "MatchStarted" }],
      }),
    });
    await continuar(page);
    await expect(page.getByTestId("senda-batalla")).toHaveAttribute(
      "data-retomada",
      "false",
      CARGA,
    );
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await page.getByTestId("accion-terminar").click();
    await expect.poll(async () => (await registro(page))?.asalto).toBe(2);
    await evidencia(page, "registro-de-otro-asalto-descartado");
  });
});
