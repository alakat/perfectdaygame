// La Senda v2, carril C (R2, C2-10): encrucijada y mal encuentro con piel nueva (ESP-011 §5.11): cada opción lleva
// el icono de lo que cuesta o da y los costes de tiempo van en tramos. DEC-061, DEC-065.
import { expect, test } from "./evidence";
import {
  aplicar,
  continuar,
  enEncuentro,
  enMalEncuentro,
  inyectar,
  leerGuardado,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";

test.describe("La Senda v2: encrucijada y mal encuentro", () => {
  test("TC-736 cada opción lleva el icono de lo que cuesta o da y el tiempo en tramos; elegir aplica sus efectos", async ({
    page,
    evidencia,
  }) => {
    const run = enEncuentro("puente_roto");
    const p = run.pendiente;
    if (p?.fase !== "encrucijada") throw new Error(`fase ${run.fase}`);
    await inyectar(page, run);
    await continuar(page);
    await expect(
      page.getByTestId("senda-encrucijada").locator("h2 [data-arte]") /* EXP-ARTE: PNG o SVG */,
    ).toHaveCount(1);
    for (const o of p.opciones) {
      const icono = page.getByTestId(`senda-opcion-icono-${o.id}`);
      await expect(icono).toHaveAttribute("data-icono", /^ui\./);
      await expect(icono.locator("[data-arte]")).toHaveCount(1);
      const efectos = page.getByTestId(`senda-opcion-efectos-${o.id}`).locator("li");
      await expect(efectos).toHaveCount(o.efectos.length);
      for (const [i, e] of o.efectos.entries()) {
        await expect(efectos.nth(i)).toHaveAttribute("data-icono", /^ui\./);
        if (e.kind === "reloj") {
          await expect(efectos.nth(i)).toHaveAttribute("data-icono", "ui.tiempo.tramo");
          await expect(efectos.nth(i)).toContainText(
            `+${e.tramos} ${e.tramos === 1 ? "tramo" : "tramos"}`,
          );
        }
      }
    }
    const rodeo = p.opciones.find((o) => o.efectos.some((e) => e.kind === "reloj"));
    if (!rodeo) throw new Error("sin opción con tiempo");
    await expect(page.getByTestId(`senda-opcion-icono-${rodeo.id}`)).toHaveAttribute(
      "data-icono",
      "ui.tiempo.tramo",
    );
    await evidencia(page, "encrucijada-con-iconos");
    const esperado = aplicar(run, { type: "elegirOpcion", opcionId: rodeo.id });
    await page.getByTestId(`senda-opcion-${rodeo.id}`).click();
    await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("encrucijada");
    expect((await leerGuardado(page)).reloj).toBe(esperado.reloj);
    await evidencia(page, "rodeo-elegido");

    // Mal encuentro: la misma piel, con la marcha en curso en tramos.
    const mal = enMalEncuentro("marcha");
    const m = mal.pendiente;
    if (m?.fase !== "malEncuentro") throw new Error("sin mal encuentro");
    await reemplazar(page, mal);
    await continuar(page);
    await expect(
      page.getByTestId("senda-mal-encuentro").locator("h2 [data-arte]") /* EXP-ARTE: PNG o SVG */,
    ).toHaveCount(1);
    await expect(page.getByTestId("senda-mal-encuentro-origen")).toContainText("tramo");
    for (const o of m.opciones)
      await expect(
        page.getByTestId(`senda-opcion-icono-${o.id}`).locator("[data-arte]"),
      ).toHaveCount(1);
    await evidencia(page, "mal-encuentro-con-iconos");
  });

  test("TC-737 [alternativo] la opción no disponible se ve apagada, con su icono y su motivo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const conCoste = ctx.config.encuentros.find((e) =>
      e.opciones.some((o) => (o.coste?.provisiones ?? 0) > 0),
    );
    if (!conCoste) throw new Error("ningún encuentro con coste");
    const pobre = enEncuentro(conCoste.id, (r) => ({ ...r, provisiones: 0 }));
    const p = pobre.pendiente;
    if (p?.fase !== "encrucijada") throw new Error(`fase ${pobre.fase}`);
    const cara = p.opciones.find((o) => !o.disponible);
    if (!cara) throw new Error("ninguna opción no disponible");
    await inyectar(page, pobre);
    await continuar(page);
    const ficha = page.getByTestId(`senda-opcion-ficha-${cara.id}`);
    await expect(ficha).toHaveAttribute("data-disponible", "false");
    await expect(ficha).toHaveClass(/senda-apagada/);
    await expect(
      page.getByTestId(`senda-opcion-icono-${cara.id}`).locator("[data-arte]"),
    ).toHaveCount(1);
    await expect(
      page.getByTestId(`senda-opcion-coste-${cara.id}`).locator("[data-arte]").first(),
    ).toBeVisible();
    await expect(page.getByTestId(`senda-opcion-${cara.id}`)).toBeDisabled();
    await expect(page.getByTestId(`senda-opcion-motivo-${cara.id}`)).toBeVisible();
    await expect(page.getByTestId(`senda-opcion-motivo-${cara.id}`)).toHaveAttribute(
      "data-motivo",
      cara.motivo ?? "",
    );
    await evidencia(page, "opcion-no-disponible");
  });
});
