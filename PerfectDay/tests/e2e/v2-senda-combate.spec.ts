// La Senda v2, carril C (R2, C2-12): rivales en combate (ESP-011 §5.1 y §5.2; BRIEF-C, regla cerrada 11; HU-062 y
// HU-052). «Ficha completa» abre FichaUnidad (propia o rival) por `onUnitInfo`; `avisos` marca a la rival con
// Sentencia; la cabecera dice el asalto en curso y avisa si el rival despliega fuera de su zona. DEC-077, DEC-079.
import type { Page } from "@playwright/test";
import { battleSetup, type RunState } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  conPrimeraParada,
  continuar,
  desplegarTodas,
  enRelevo,
  inyectar,
  marchar,
  nueva,
  sendaCtx,
} from "./senda-fixtures";

const CARGA = { timeout: 60_000 };

/**
 * La senda en batalla con la primera rival del asalto en curso marcada con Sentencia y, si `fuera`, el asalto con
 * un despliegue fuera de su zona; los avisos del rival, en el orden del núcleo (ESP-012 §4.4, regla 15).
 */
function enBatallaCon(despliegue: RunState, fuera: boolean): RunState {
  const p = despliegue.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${despliegue.fase}`);
  const actual = p.asalto - 1;
  const avisos = [
    "sentencia" as const,
    ...(fuera ? (["fueraDeZona"] as const) : []),
    ...p.rival.avisos.filter((x) => x !== "sentencia" && x !== "fueraDeZona"),
  ];
  return desplegarTodas({
    ...despliegue,
    pendiente: {
      ...p,
      rival: {
        ...p.rival,
        asaltos: p.rival.asaltos.map((a, i) =>
          i === actual
            ? {
                ...a,
                ...(fuera ? { despliegue: "flancos" as const } : {}),
                units: a.units.map((u, j) => ({ ...u, sentencia: j === 0 })),
              }
            : a,
        ),
        avisos,
      },
    },
  });
}

async function aLaBatalla(page: Page, run: RunState): Promise<void> {
  await inyectar(page, run);
  await continuar(page);
  await expect(page.getByTestId("medidor-tramo")).toBeVisible(CARGA);
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
}

test.describe("La Senda v2: rivales en combate", () => {
  test("TC-741 «Ficha completa» abre la ficha de La Senda de la unidad propia y de la rival", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = enBatallaCon(marchar(conPrimeraParada("batalla", nueva())), false);
    const setup = battleSetup(ctx, run);
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    await aLaBatalla(page, run);
    await evidencia(page, "batalla");
    // La unidad activa (propia en su turno): su ficha de La Senda, con su clave de la compañía.
    const boton = page.getByTestId("accion-ficha-completa");
    const mid = (await boton.getAttribute("data-unidad")) ?? "";
    const key = setup.unidades[mid];
    expect(key).toBeDefined();
    await boton.click();
    const ficha = page.getByTestId("senda-ficha");
    await expect(ficha).toBeVisible();
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-bando", "compania");
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-unidad", key ?? "");
    await expect(ficha.getByTestId("senda-ficha-exp")).toBeVisible();
    // La ficha de la pantalla de partida no se abre: manda la de La Senda.
    await expect(page.getByTestId("ficha")).toHaveCount(0);
    await evidencia(page, "ficha-propia");
    await page.keyboard.press("Escape");
    await expect(ficha).toHaveCount(0);
    // La rival marcada: pulsar su insignia la señala; «Ficha completa» abre su ficha, sin Experiencia.
    await page.locator('[data-testid="capa-aviso"][data-unidad="B1"]').click();
    await expect(boton).toHaveAttribute("data-unidad", "B1");
    await boton.click();
    await expect(ficha).toBeVisible();
    const rival = p.rival.asaltos[p.asalto - 1]?.units[0];
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-bando", "rival");
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-unidad", rival?.unitId ?? "");
    await expect(ficha.getByTestId("senda-ficha-exp")).toHaveCount(0);
    await expect(ficha.getByTestId("senda-ficha-rango")).toHaveAttribute(
      "data-rango",
      String(rival?.rank),
    );
    await evidencia(page, "ficha-rival");
  });

  test("TC-742 la rival con Sentencia lleva su insignia y la cabecera dice el asalto y que despliega fuera de su zona", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    // Segundo asalto de una parada de dos (relevo ya ganado), con Sentencia y despliegue en los flancos.
    const run = enBatallaCon(enRelevo(), true);
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    await aLaBatalla(page, run);
    const cab = page.getByTestId("senda-batalla-cabecera");
    await expect(cab.getByTestId(`asalto-${p.asalto}`)).toHaveText(
      `Asalto ${p.asalto} de ${p.asaltos}`,
    );
    await expect(cab.getByTestId("senda-batalla-fuera-de-zona")).toHaveText(
      "Despliega fuera de su zona",
    );
    const insignia = page.locator('[data-testid="capa-aviso"][data-unidad="B1"]');
    await expect(insignia).toBeVisible();
    await expect(page.getByTestId("capa-aviso")).toHaveCount(1);
    await insignia.hover();
    await expect(page.getByTestId("ayuda")).toContainText("Lleva Sentencia");
    await evidencia(page, "insignia-y-cabecera");

    // Sin Sentencia ni despliegue fuera de su zona: ni insignia ni aviso.
    const limpio = desplegarTodas(enRelevo());
    const otra = await page.context().browser()?.newContext();
    if (!otra) throw new Error("sin navegador");
    const pagina = await otra.newPage();
    await inyectar(pagina, limpio);
    await pagina.goto(`${new URL(page.url()).origin}/?modo=senda&anim=0&ia=0`);
    await pagina.getByTestId("senda-continuar").click();
    await expect(pagina.getByTestId("medidor-tramo")).toBeVisible(CARGA);
    await expect(pagina.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await expect(pagina.getByTestId("capa-aviso")).toHaveCount(0);
    await expect(pagina.getByTestId("senda-batalla-fuera-de-zona")).toHaveCount(0);
    await expect(pagina.getByTestId("asalto-2")).toBeVisible();
    await evidencia(pagina, "sin-avisos");
    await otra.close();
  });
});
