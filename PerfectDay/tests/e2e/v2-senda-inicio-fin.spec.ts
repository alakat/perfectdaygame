// La Senda v2, carril C (R2, C2-11): inicio, fin y crónica (ESP-011 §5.10 y §5.11; HU-053). Las compañías se eligen
// viendo los retratos de sus unidades y su afinidad de luz; el fin enseña las muertas con retrato y epitafio y la
// puntuación con el multiplicador del modo (de `runScore`); la crónica, los epitafios con retrato y sello. DEC-080.
import { runScore, unitAffinity } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  conMuerta,
  cronicaCompleta,
  cronicaCon,
  continuar,
  inyectar,
  inyectarCronica,
  leerGuardado,
  nueva,
  RAPIDO,
  sendaCtx,
} from "./senda-fixtures";
import { empezarCon } from "./nueva-senda";

test.describe("La Senda v2: inicio, fin y crónica", () => {
  test("TC-738 cada compañía enseña los retratos de sus unidades con su afinidad de luz", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    await inyectarCronica(page, cronicaCompleta());
    await page.goto(`/?modo=senda&semilla=101&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId("senda-companias")).toBeVisible();
    for (const c of ctx.config.companias) {
      const fila = page.getByTestId(`senda-compania-retratos-${c.id}`);
      await expect(fila.locator("li")).toHaveCount(c.units.length);
      for (const [i, ref] of c.units.entries()) {
        const r = page.getByTestId(`senda-compania-retrato-${c.id}-${i}`);
        await expect(r).toHaveAttribute("data-unidad", ref.unitId);
        await expect(r).toHaveAttribute("data-afinidad", unitAffinity(ctx, ref.unitId).afinidad);
        await expect(r.locator("[data-arte]").first()).toBeVisible(); // EXP-ARTE: PNG o SVG
      }
      await expect(page.getByTestId(`senda-compania-${c.id}`)).toBeEnabled();
    }
    await evidencia(page, "companias-con-retratos");
    await empezarCon(page, ctx.config.companias[0]?.id ?? "");
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await evidencia(page, "senda-empezada");
  });

  test("TC-739 el fin enseña las muertas con retrato y epitafio y la puntuación con el multiplicador; la crónica, el epitafio con retrato y sello", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // Senda con una muerta (muerte permanente) que se abandona: el fin es el de la senda guardada.
    const run = conMuerta(nueva(), "u1");
    const muerta = run.muertas.find((u) => u.key === "u1");
    if (!muerta) throw new Error("sin muerta");
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-abandonar").click();
    await page.getByTestId("senda-abandonar-confirmar").click();
    await expect(page.getByTestId("senda-fin")).toBeVisible();
    const fin = await leerGuardado(page);
    const lapida = page.getByTestId("senda-fin-muerta-u1");
    await expect(lapida).toContainText(`Aquí yace ${muerta.nombre}`);
    await expect(lapida).toContainText(`de rango ${muerta.rank}`);
    await expect(lapida.locator(".senda-retrato-gris [data-arte]").first()).toBeVisible();
    const score = runScore(ctx, fin);
    expect(score.multiplicador).toBe(ctx.config.modos.muertePermanente.multPuntuacion);
    await expect(page.getByTestId("senda-puntos-multiplicador")).toHaveAttribute(
      "data-multiplicador",
      String(score.multiplicador),
    );
    await expect(page.getByTestId("senda-puntos-total")).toHaveAttribute(
      "data-total",
      String(score.total),
    );
    for (const l of score.lineas)
      await expect(page.getByTestId(`senda-puntos-${l.concepto}`)).toHaveAttribute(
        "data-puntos",
        String(l.puntos),
      );
    await expect(page.getByTestId("senda-fin").getByTestId("sello-modo")).toHaveAttribute(
      "data-modo",
      "permanente",
    );
    await evidencia(page, "fin-con-muerta");
    // La crónica: el epitafio con su retrato y el sello del modo.
    await page.getByTestId("senda-otra").click();
    const epitafio = page.getByTestId("senda-epitafio-0");
    await expect(epitafio).toContainText(`Aquí yace ${muerta.nombre}`);
    await expect(epitafio.locator(".senda-retrato-gris [data-arte]").first()).toBeVisible();
    await expect(page.getByTestId("senda-epitafio-0-modo")).toHaveAttribute(
      "data-modo",
      "permanente",
    );
    await expect(page.getByTestId("senda-cronica-mejor-0-modo")).toHaveAttribute(
      "data-modo",
      "permanente",
    );
    await evidencia(page, "cronica-con-epitafio");
  });

  test("TC-740 [alternativo] una compañía bloqueada enseña sus retratos apagados y no se puede elegir", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const bloqueada = ctx.config.companias.find((c) => c.desbloqueo);
    if (!bloqueada) throw new Error("sin compañías bloqueadas");
    // Este caso no inyecta cronicaCompleta: la crónica no tiene ningún desbloqueo.
    await inyectarCronica(page, cronicaCon([]));
    await page.goto(`/?modo=senda&semilla=77&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    const ficha = page.getByTestId(`senda-compania-ficha-${bloqueada.id}`);
    await expect(ficha).toHaveAttribute("data-bloqueada", "true");
    await expect(ficha).toHaveClass(/senda-bloqueada/);
    await expect(
      page.getByTestId(`senda-compania-retratos-${bloqueada.id}`).locator("li"),
    ).toHaveCount(bloqueada.units.length);
    await expect(page.getByTestId(`senda-compania-${bloqueada.id}`)).toBeDisabled();
    await expect(page.getByTestId(`senda-compania-bloqueada-${bloqueada.id}`)).toContainText(
      "Bloqueada",
    );
    const filtro = await page
      .getByTestId(`senda-compania-retratos-${bloqueada.id}`)
      .evaluate((el) => getComputedStyle(el).filter);
    expect(filtro).toContain("grayscale");
    await evidencia(page, "compania-bloqueada");
  });
});
