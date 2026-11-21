// La Senda v2, carril C (R1, C1-05): mapa y descansos en tramos (ESP-011 §5.3, §5.5 y §5.8; HU-049 y HU-069). La
// llegada y la luz salen de `arrivals()` y los descansos de `restOptions()`; el reloj de la cabecera marca dónde
// se acabaría. Los textos se componen con los formatos del cliente y la configuración.
import { arrivals, clockParts, restOptions } from "../../packages/senda/src/index";
import {
  formatFranja,
  formatMomento,
  formatTramos,
  pct,
} from "../../apps/client/src/game/senda/format";
import { expect, test } from "./evidence";
import type { Page } from "@playwright/test";
import {
  conPrimeraParada,
  continuar,
  deNoche,
  elegirParada,
  enTramo,
  inyectar,
  leerGuardado,
  marcharA,
  nueva,
  sendaCtx,
} from "./senda-fixtures";
import type { RunState } from "../../packages/senda/src/index";

/** El reloj de la cabecera marca `llegada`: el tramo si cae en la franja actual; si no, la franja y el texto. */
async function marcaLlegada(page: Page, run: RunState, llegada: number): Promise<void> {
  const c = sendaCtx().config;
  const reloj = page.getByTestId("reloj-tramos");
  await expect(reloj).toHaveAttribute("data-llegada", String(llegada));
  const ahora = clockParts(c, run.reloj);
  const destino = clockParts(c, llegada);
  if (ahora.dia === destino.dia && ahora.franja === destino.franja) {
    await expect(page.getByTestId(`reloj-tramo-${destino.tramo}`)).toHaveAttribute(
      "data-llegada",
      "true",
    );
    await expect(page.getByTestId("reloj-acabarias")).toHaveCount(0);
  } else {
    await expect(page.getByTestId(`reloj-franja-${destino.franja}`)).toHaveAttribute(
      "data-llegada",
      "true",
    );
    await expect(page.getByTestId("reloj-acabarias")).toHaveText(
      `Acabarías en ${formatMomento(c, llegada)}`,
    );
  }
}

test.describe("La Senda v2: mapa y descansos en tramos", () => {
  test("TC-629 cada camino y cada parada enseñan sus tramos y su llegada, y la luz anunciada es la de la batalla", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // Día 1, tramo 2 del día: la marcha no empieza de noche (sin confirmación).
    const run = conPrimeraParada("batalla", enTramo("dia", 2));
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    expect(l.riesgo).toBe(0);
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("reloj-tramos")).toHaveAttribute("data-llegada", "");
    // R2 (C2-01): pulsar la parada la selecciona, enseña su llegada y la marca en la cabecera.
    await elegirParada(page, l.paradaId);
    const detalle = page.getByTestId(`senda-llegada-${l.paradaId}`);
    await expect(detalle).toHaveAttribute("data-tramos", String(l.tramos));
    await expect(detalle).toContainText(`Marcha de ${formatTramos(l.tramos)}`);
    await expect(detalle).toContainText(formatFranja(ctx.config, l.reloj).toLowerCase());
    await expect(page.locator('[data-testid^="senda-camino-"]').first()).toHaveAttribute(
      "data-tramos",
      /^\d+$/,
    );
    await marcaLlegada(page, run, l.reloj);
    await evidencia(page, "llegada-en-la-cabecera");

    // Descansos: tramos, «hasta», cura y precio, y la cabecera marca dónde se acabaría.
    await page.mouse.move(0, 0);
    await page.getByTestId("senda-descansar").click();
    const opciones = restOptions(ctx, run);
    for (const o of opciones) {
      const ficha = page.getByTestId(`senda-descanso-ficha-${o.descanso}`);
      await expect(ficha).toHaveAttribute("data-tramos", String(o.coste.tramos));
      await expect(page.getByTestId(`senda-descanso-hasta-${o.descanso}`)).toHaveText(
        `Dura ${formatTramos(o.coste.tramos)}: hasta el ${formatMomento(ctx.config, o.hasta).toLowerCase()}`,
      );
    }
    const acampar = opciones.find((o) => o.descanso === "acamparAlba") ?? opciones[0];
    if (!acampar) throw new Error("sin descansos");
    await page.getByTestId(`senda-descanso-ficha-${acampar.descanso}`).hover();
    await marcaLlegada(page, run, acampar.hasta);
    await evidencia(page, "descanso-en-la-cabecera");
    await page.getByTestId("senda-descansar-volver").click();

    // Marcha real: la luz de la batalla es la anunciada.
    await marcharA(page, l.paradaId);
    await expect(page.getByTestId("senda-despliegue")).toHaveAttribute("data-luz", l.luz);
    await expect(page.getByTestId("senda-batalla-luz")).toHaveAttribute(
      "data-reloj",
      String(l.reloj),
    );
    expect((await leerGuardado(page)).reloj).toBe(l.reloj);
    await evidencia(page, "batalla-con-la-luz-anunciada");
  });

  test("TC-630 [alternativo] una marcha que empieza de noche avisa con su riesgo y pide confirmación; descanso sin provisiones", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = conPrimeraParada("batalla", deNoche(nueva()));
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    expect(l.riesgo).toBeGreaterThan(0);
    await inyectar(page, { ...run, provisiones: 0 });
    await continuar(page);
    await elegirParada(page, l.paradaId);
    await expect(page.getByTestId(`senda-llegada-riesgo-${l.paradaId}`)).toContainText(
      pct(l.riesgo),
    );
    await page.getByTestId("senda-marchar").click();
    const aviso = page.getByTestId("senda-marcha-noche");
    await expect(aviso).toContainText(`riesgo de mal encuentro ${pct(l.riesgo)}`);
    await evidencia(page, "aviso-de-marcha-nocturna");
    await page.getByTestId("senda-marcha-noche-cancelar").click();
    await expect(aviso).toHaveCount(0);
    expect((await leerGuardado(page)).reloj).toBe(run.reloj);

    // Descanso sin provisiones: no cura y dice cuánto haría falta.
    await page.getByTestId("senda-descansar").click();
    const o = restOptions(ctx, { ...run, provisiones: 0 }).find(
      (x) => !x.pagado && x.coste.provisiones > 0,
    );
    if (!o) throw new Error("sin descanso de pago");
    await expect(page.getByTestId(`senda-descanso-sin-cura-${o.descanso}`)).toContainText(
      `harían falta ${o.coste.provisiones}`,
    );
    await evidencia(page, "descanso-sin-provisiones");
    await page.getByTestId("senda-descansar-volver").click();

    await marcharA(page, l.paradaId);
    await page.getByTestId("senda-marcha-noche-confirmar").click();
    await expect(page.getByTestId("senda-juego")).not.toHaveAttribute("data-fase", "mapa");
    expect((await leerGuardado(page)).reloj).toBeGreaterThan(run.reloj);
    await evidencia(page, "marcha-confirmada");
  });
});
