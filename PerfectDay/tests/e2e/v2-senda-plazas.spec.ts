// La Senda v2, carril C (R1, C1-06): plazas de despliegue (ESP-011 §5.6 y §5.8; HU-067 y HU-069; DEC-069). La
// oferta sale de `slotOffer` y de `pendiente`; los precios y los topes se leen de la configuración.
import { slotOffer, type RunState } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  companiaLlena,
  conPlazas,
  conPrimeraParada,
  continuar,
  enParada,
  enTramo,
  inyectar,
  leerGuardado,
  marchar,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";

/** Senda de día con cuatro unidades (una más que las plazas iniciales). */
function conCuatro(base: RunState = enTramo("dia", 2)): RunState {
  const llena = companiaLlena(base);
  return { ...llena, compania: llena.compania.slice(0, 4) };
}

/** Senda en un mercado (o un campamento) con provisiones de sobra. */
function enParadaCon(tipo: "mercado" | "campamento", base: RunState = conCuatro()): RunState {
  // Las provisiones antes de llegar: la oferta (disponible o no) se calcula al entrar en la parada.
  return enParada(tipo, { ...base, provisiones: 999 });
}

test.describe("La Senda v2: plazas de despliegue", () => {
  test("TC-631 desplegar con 3 plazas y 4 unidades: la cuarta queda en la reserva y no cabe sin sacar a otra", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const c = ctx.config.compania;
    const run = marchar(conPrimeraParada("batalla", conCuatro()));
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
    expect(p.maximo).toBe(c.plazasIniciales);
    await inyectar(page, run);
    await continuar(page);
    const oferta = slotOffer(ctx, run);
    for (let n = 1; n <= c.plazasMax; n++) {
      const estado = n <= p.plazas ? "ocupada" : n === oferta.siguiente ? "siguiente" : "bloqueada";
      await expect(page.getByTestId(`plaza-${n}`)).toHaveAttribute("data-estado", estado);
    }
    await expect(page.getByTestId("senda-despliegue-contador")).toHaveText(
      `En batalla: ${p.maximo} de ${p.maximo}`,
    );
    const [u1, , , u4] = run.compania;
    if (!u1 || !u4) throw new Error("sin cuatro unidades");
    await expect(page.getByTestId(`senda-despliegue-${u4.key}`)).toHaveAttribute(
      "data-estado",
      "reserva",
    );
    await expect(page.getByTestId(`senda-despliegue-estado-${u4.key}`)).toHaveText(
      "Reserva · no gana Experiencia",
    );
    await evidencia(page, "propuesta-de-despliegue");

    await page.getByTestId(`senda-desplegar-${u4.key}`).click();
    await expect(page.getByTestId("senda-plazas-llenas")).toHaveText(
      "No quedan plazas libres: saca a otra unidad. La siguiente plaza se compra en un mercado o un campamento.",
    );
    await expect(page.getByTestId(`senda-desplegar-${u4.key}`)).not.toBeChecked();
    await page.getByTestId("plaza-candado").click();
    await expect(page.getByTestId("plaza-candado-precio")).toHaveAttribute(
      "data-precio",
      String(oferta.precio),
    );
    await expect(page.getByTestId("plaza-candado-info")).not.toContainText("Comprar");
    await evidencia(page, "plazas-llenas-y-candado");
    await page.getByTestId("popup-cerrar").click();

    await page.getByTestId(`senda-desplegar-${u1.key}`).click();
    await page.getByTestId(`senda-desplegar-${u4.key}`).click();
    await expect(page.getByTestId(`senda-despliegue-${u4.key}`)).toHaveAttribute(
      "data-estado",
      "batalla",
    );
    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("senda-batalla")).toBeVisible();
    const g = await leerGuardado(page);
    expect(g.pendiente?.fase).toBe("batalla");
    if (g.pendiente?.fase === "batalla") {
      expect(g.pendiente.desplegadas).toContain(u4.key);
      expect(g.pendiente.desplegadas).not.toContain(u1.key);
    }
    await evidencia(page, "batalla-con-la-cuarta");
  });

  test("TC-632 comprar una plaza en el mercado sube el contador y el máximo de la batalla siguiente", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = enParadaCon("mercado");
    const oferta = slotOffer(ctx, run);
    if (oferta.precio === null) throw new Error("sin plaza a la venta");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-articulo-plaza")).toHaveAttribute(
      "data-precio",
      String(oferta.precio),
    );
    // C2-08: la plaza va a la cesta, que enseña provisiones − precio = resto; se paga desde la cesta.
    await page.getByTestId("senda-comprar-plaza").click();
    await expect(page.getByTestId("senda-cesta-plaza")).toBeVisible();
    await expect(page.getByTestId("senda-cesta-cuenta")).toContainText(
      `${run.provisiones} − ${oferta.precio} = ${run.provisiones - oferta.precio}`,
    );
    await evidencia(page, "confirmar-plaza");
    await page.getByTestId("senda-cesta-pagar").click();
    await expect(page.getByTestId("senda-plazas")).toHaveAttribute(
      "data-plazas",
      String(run.plazas + 1),
    );
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(run.provisiones - oferta.precio),
    );
    await evidencia(page, "plaza-comprada");

    await page.getByTestId("senda-mercado-salir").click();
    const g = await leerGuardado(page);
    expect(g.plazas).toBe(run.plazas + 1);
    // La batalla siguiente admite una unidad más.
    const despliegue = marchar(conPrimeraParada("batalla", { ...g, reloj: run.reloj }));
    const p = despliegue.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${despliegue.fase}`);
    expect(p.maximo).toBe(run.plazas + 1);
    await reemplazar(page, despliegue);
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue-contador")).toHaveText(
      `En batalla: ${run.plazas + 1} de ${run.plazas + 1}`,
    );
    await evidencia(page, "batalla-siguiente-con-una-plaza-mas");
  });

  test("TC-633 en el campamento se compra una plaza y, con muerte permanente, se recluta", async ({
    page,
    evidencia,
  }) => {
    const base = enTramo("dia", 2);
    const run = enParadaCon("campamento", base);
    const p = run.pendiente;
    if (p?.fase !== "campamento" || !p.plaza || !p.recluta)
      throw new Error("campamento sin ofertas");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-campamento-ficha-plaza")).toHaveAttribute(
      "data-precio",
      String(p.plaza.coste.provisiones),
    );
    await page.getByTestId("senda-campamento-plaza").click();
    await expect(page.getByTestId("plaza-confirmar-provisiones")).toContainText(
      `${run.provisiones} → ${run.provisiones - p.plaza.coste.provisiones}`,
    );
    await page.getByTestId("plaza-confirmar-comprar").click();
    await expect(page.getByTestId("senda-plazas")).toHaveAttribute(
      "data-plazas",
      String(run.plazas + 1),
    );
    await evidencia(page, "plaza-comprada-en-el-campamento");

    await expect(page.getByTestId("senda-campamento-ficha-recluta")).toBeVisible();
    await page.getByTestId("senda-campamento-recluta").click();
    await expect(page.getByTestId("senda-compania-resumen").locator("li")).toHaveCount(
      run.compania.length + 1,
    );
    const g = await leerGuardado(page);
    expect(g.compania).toHaveLength(run.compania.length + 1);
    expect(g.fase).toBe("campamento");
    await evidencia(page, "recluta-en-el-campamento");
  });

  test("TC-634 [alternativo] sin provisiones dice cuánto falta; plazas llenas; con el máximo de plazas", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const c = ctx.config.compania;
    const pobre = enParada("mercado", { ...conCuatro(), provisiones: 0 });
    const oferta = slotOffer(ctx, pobre);
    if (oferta.precio === null) throw new Error("sin plaza a la venta");
    await inyectar(page, pobre);
    await continuar(page);
    await expect(page.getByTestId("senda-comprar-plaza")).toBeDisabled();
    await expect(page.getByTestId("senda-articulo-motivo-plaza")).toContainText(
      `Faltan ${oferta.precio}.`,
    );
    await evidencia(page, "sin-provisiones");

    // Con el máximo de plazas: el mercado no vende plaza y la pantalla de despliegue lo dice.
    const maximo = conPlazas(conCuatro(), c.plazasMax);
    const mercado = enParada("mercado", { ...maximo, provisiones: 999 });
    await reemplazar(page, mercado);
    await continuar(page);
    await expect(page.getByTestId("senda-articulo-plaza")).toHaveCount(0);
    await evidencia(page, "mercado-sin-plaza");

    const despliegue = marchar(conPrimeraParada("batalla", maximo));
    await reemplazar(page, despliegue);
    await continuar(page);
    await expect(page.getByTestId("plazas-maximo")).toHaveText(/Máximo de plazas/);
    await expect(page.getByTestId("plaza-candado")).toHaveCount(0);
    await evidencia(page, "despliegue-con-el-maximo");
  });
});
