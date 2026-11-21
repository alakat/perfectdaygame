// La Senda v2, carril C (R2, C2-06): ascenso con previsualización (ESP-011 §5.7; BRIEF-C, regla cerrada 17). La
// unidad entera, las opciones con su antes y después y «qué cambia» con `previewAscension` y, para armas y
// hechizos, contra `previewAscension(...).rivalTipo`. Nada se aplica sin confirmar.
import type { Attr } from "../../packages/content/src/index";
import {
  lightAt,
  previewAscension,
  runCatalog,
  unitAttrs,
  type RunState,
} from "../../packages/senda/src/index";
import { unidadEnBatalla } from "../../apps/client/src/game/senda/ensenanzas";
import { cambiosAscenso } from "../../apps/client/src/game/senda/ficha";
import { expect, test } from "./evidence";
import { continuar, enAscenso, inyectar, leerGuardado, sendaCtx } from "./senda-fixtures";

/** ¿El atributo `a` cambia algún número de una acción de la unidad del ascenso pendiente? */
function cambiaAcciones(run: RunState, a: Attr): boolean {
  const ctx = sendaCtx();
  const p = run.pendiente;
  if (p?.fase !== "ascenso") throw new Error("sin ascenso");
  const u = run.compania.find((x) => x.key === p.unidad);
  const r = previewAscension(ctx, run, p.unidad, a);
  if (!u || !r.ok) throw new Error("sin previsualización");
  const cat = runCatalog(ctx, run, lightAt(ctx.config, run.reloj));
  return cambiosAscenso(
    cat,
    unidadEnBatalla(cat, u),
    r.attrsAntes,
    r.attrsDespues,
    { antes: r.pvMaxAntes, despues: r.pvMaxDespues },
    r.rivalTipo,
  ).some((c) => c.accion && c.cambia);
}

test.describe("La Senda v2: ascenso con previsualización", () => {
  test("TC-725 pasar por una opción enseña qué cambia; los valores previsualizados son los de la unidad tras confirmar", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = enAscenso();
    const p = run.pendiente;
    if (p?.fase !== "ascenso") throw new Error("sin ascenso");
    const a = p.opciones[0];
    if (!a) throw new Error("sin opciones");
    const r = previewAscension(ctx, run, p.unidad, a);
    if (!r.ok) throw new Error(r.code);
    await inyectar(page, run);
    await continuar(page);
    const asc = page.getByTestId("senda-ascenso");
    await expect(asc).toHaveAttribute("data-unidad", p.unidad);
    await expect(page.getByTestId("senda-ascenso-confirmar")).toBeDisabled();
    await evidencia(page, "ascenso-sin-elegir");
    // Pasar por la opción: la columna de la unidad resalta el atributo con su valor nuevo y «qué cambia» lo detalla.
    await page.getByTestId(`senda-ascenso-${a}`).hover();
    await expect(page.getByTestId("senda-ascenso-cambios")).toHaveAttribute("data-attr", a);
    await expect(page.getByTestId(`senda-ascenso-attr-${a}`)).toHaveAttribute(
      "data-nuevo",
      String(r.attrsDespues[a]),
    );
    await expect(page.getByTestId("senda-ascenso-rival-tipo")).toContainText(
      `contra un ${r.rivalTipo.unit.name} de rango 1`,
    );
    if (r.pvMaxDespues !== r.pvMaxAntes)
      await expect(page.getByTestId("senda-ascenso-cambio-pv")).toHaveAttribute(
        "data-despues",
        String(r.pvMaxDespues),
      );
    await evidencia(page, "que-cambia");
    // Nada se aplica sin confirmar: pulsar solo selecciona.
    await page.getByTestId(`senda-ascenso-${a}`).click();
    await expect(asc).toHaveAttribute("data-elegida", a);
    expect((await leerGuardado(page)).fase).toBe("ascenso");
    await page.getByTestId("senda-ascenso-confirmar").click();
    await expect
      .poll(async () => {
        const g = await leerGuardado(page);
        return g.pendiente?.fase === "ascenso" ? g.pendiente.punto : "fin";
      })
      .not.toBe(p.punto);
    const g = await leerGuardado(page);
    const tras = g.compania.find((u) => u.key === p.unidad);
    expect(tras?.attrs[a]).toBe(r.despues.attrs[a]);
    // Mientras no haya más puntos que cambien atributos ajenos, los efectivos coinciden con la previsualización.
    if (g.pendiente?.fase !== "ascenso" || g.pendiente.unidad !== p.unidad)
      expect(unitAttrs(ctx, g, p.unidad)[a]).toBe(r.attrsDespues[a]);
    await evidencia(page, "punto-confirmado");
  });

  test("TC-726 una opción que no cambia ninguna acción lo dice expresamente y enseña lo que no cambia", async ({
    page,
    evidencia,
  }) => {
    const base = enAscenso();
    const p = base.pendiente;
    if (p?.fase !== "ascenso") throw new Error("sin ascenso");
    let a = p.opciones.find((x) => !cambiaAcciones(base, x));
    let run = base;
    if (!a) {
      // Ninguna ofrecida: se ofrece la Vitalidad, que no cambia ninguna acción (solo los PV).
      run = enAscenso(["VIT", ...p.opciones.filter((x) => x !== "VIT")]);
      a = "VIT";
    }
    expect(cambiaAcciones(run, a)).toBe(false);
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId(`senda-ascenso-${a}`).focus();
    await expect(page.getByTestId("senda-ascenso-cambios")).toHaveAttribute("data-attr", a);
    await expect(page.getByTestId("senda-ascenso-sin-cambios")).toHaveText(
      "No cambia ninguna de sus acciones.",
    );
    await expect(page.locator('[data-testid^="senda-ascenso-igual-arma-"]').first()).toBeVisible();
    await evidencia(page, "no-cambia-ninguna-accion");
  });

  test("TC-727 [alternativo] con una sola opción se explica por qué; recargar sin confirmar mantiene el ascenso", async ({
    page,
    evidencia,
  }) => {
    const base = enAscenso();
    const p = base.pendiente;
    if (p?.fase !== "ascenso") throw new Error("sin ascenso");
    const a = p.opciones[0];
    if (!a) throw new Error("sin opciones");
    const run = enAscenso([a]);
    await inyectar(page, run);
    await continuar(page);
    await expect(
      page.getByTestId("senda-ascenso-eleccion").locator("button[data-valor]"),
    ).toHaveCount(1);
    await expect(page.getByTestId("senda-ascenso-unica")).toContainText("Solo puede subir");
    // Con una sola opción ya se ve qué cambia y se puede confirmar.
    await expect(page.getByTestId("senda-ascenso-cambios")).toHaveAttribute("data-attr", a);
    await expect(page.getByTestId("senda-ascenso-confirmar")).toBeEnabled();
    await evidencia(page, "una-sola-opcion");
    // Elegir sin confirmar y recargar: el ascenso sigue pendiente, sin aplicar.
    await page.getByTestId(`senda-ascenso-${a}`).click();
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-ascenso")).toHaveAttribute("data-punto", String(p.punto));
    await expect(page.getByTestId("senda-ascenso")).toHaveAttribute("data-elegida", "");
    const g = await leerGuardado(page);
    expect(g.fase).toBe("ascenso");
    expect(g.compania.find((u) => u.key === p.unidad)?.attrs[a]).toBe(
      run.compania.find((u) => u.key === p.unidad)?.attrs[a],
    );
    await evidencia(page, "ascenso-pendiente-tras-recargar");
  });
});
