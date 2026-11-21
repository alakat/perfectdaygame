// Ola 3, carril C (R2, parte 1): reliquias por clase en la cabecera, oferta de reliquias y pacto tras una élite y
// ficha de unidad con sus aflicciones (DEC-054, DEC-059, DEC-061; HU-044, HU-048). Lo esperado se lee del núcleo.
import { unitAttrs } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  afliccionDePrueba,
  conAfliccion,
  continuar,
  enBotinDe,
  inyectar,
  leerGuardado,
  nueva,
  reemplazar,
  sendaCtx,
  sinDesplazamientoHorizontal,
  victoriaSegura,
} from "./senda-fixtures";

/** Opciones del botín de élite separadas por clase (las reliquias y los pactos llevan su efecto). */
function ofertaDeElite() {
  const run = enBotinDe("elite");
  const p = run.pendiente;
  if (p?.fase !== "botin") throw new Error(`fase ${run.fase}`);
  const reliquias = p.opciones.filter((o) => o.efectos.some((e) => e.kind === "reliquia"));
  const pactos = p.opciones.filter((o) => o.efectos.some((e) => e.kind === "pacto"));
  return { run, opciones: p.opciones, reliquias, pactos };
}

test.describe("La Senda R2: reliquias, pactos y ficha de unidad", () => {
  test("TC-515 tras elegir una reliquia del botín de élite aparece en su grupo de la cabecera", async ({
    page,
    evidencia,
  }) => {
    const { run, opciones, reliquias } = ofertaDeElite();
    const elegida = reliquias[0];
    if (!elegida) throw new Error("la élite no ofrece reliquias");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-botin")).toHaveAttribute("data-origen", "elite");
    // v2: sin reliquias, la cabecera lo dice («Sin reliquias»).
    await expect(page.getByTestId("senda-reliquias")).toHaveAttribute("data-cantidad", "0");
    await expect(page.getByTestId("senda-reliquias-vacia")).toHaveText("Sin reliquias");
    const i = opciones.findIndex((o) => o.id === elegida.id);
    await expect(page.getByTestId(`senda-botin-ficha-${i}`)).toHaveAttribute(
      "data-clase",
      "reliquia",
    );
    await evidencia(page, "botin-de-elite");
    await page.getByTestId(`senda-botin-${i}`).click();
    await expect.poll(async () => (await leerGuardado(page)).reliquias).toContain(elegida.id);
    const grupo = page.getByTestId("senda-reliquias-reliquia");
    await expect(grupo).toBeVisible();
    await expect(grupo.getByTestId(`senda-reliquia-${elegida.id}`)).toContainText(
      sendaCtx().config.reliquias.lista.find((r) => r.id === elegida.id)?.name ?? "",
    );
    await expect(page.getByTestId("senda-reliquias-pacto")).toHaveCount(0);
    await expect(page.getByTestId("senda-reliquias-vacia")).toHaveCount(0);
    await evidencia(page, "reliquia-en-la-cabecera");
  });

  test("TC-516 oferta de pacto: ventaja y contrapartida a la vista, se acepta o se elige una reliquia", async ({
    page,
    evidencia,
  }) => {
    const { run, opciones, reliquias, pactos } = ofertaDeElite();
    const pacto = pactos[0];
    if (!pacto) throw new Error("la élite no ofrece pacto");
    const ip = opciones.findIndex((o) => o.id === pacto.id);
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId(`senda-botin-ficha-${ip}`)).toHaveAttribute(
      "data-clase",
      "pacto",
    );
    const def = sendaCtx().config.reliquias.lista.find((r) => r.id === pacto.id);
    await expect(page.getByTestId(`senda-pacto-${pacto.id}`).locator("li")).toHaveCount(
      def?.efectos.length ?? 0,
    );
    await expect(page.getByTestId(`senda-pacto-aviso-${pacto.id}`)).toContainText(
      "no se puede quitar",
    );
    // La oferta permite elegir una reliquia en su lugar.
    for (const r of reliquias)
      await expect(
        page.getByTestId(`senda-botin-${opciones.findIndex((o) => o.id === r.id)}`),
      ).toBeEnabled();
    await evidencia(page, "oferta-con-pacto");
    await page.getByTestId(`senda-botin-${ip}`).click();
    await expect(
      page.getByTestId("senda-reliquias-pacto").getByTestId(`senda-reliquia-${pacto.id}`),
    ).toBeVisible();
    await expect(page.getByTestId(`senda-reliquia-quitar-${pacto.id}`)).toContainText(
      "no se puede quitar",
    );
    expect((await leerGuardado(page)).reliquias).toContain(pacto.id);
    await evidencia(page, "pacto-aceptado");

    // La misma oferta, eligiendo una reliquia en lugar del pacto.
    const reliquia = reliquias[0];
    if (!reliquia) throw new Error("la élite no ofrece reliquias");
    await reemplazar(page, run);
    await continuar(page);
    await page
      .getByTestId(`senda-botin-${opciones.findIndex((o) => o.id === reliquia.id)}`)
      .click();
    await expect(page.getByTestId(`senda-reliquia-${reliquia.id}`)).toBeVisible();
    await expect(page.getByTestId("senda-reliquias-pacto")).toHaveCount(0);
    const g = await leerGuardado(page);
    expect(g.reliquias).toContain(reliquia.id);
    expect(g.reliquias).not.toContain(pacto.id);
    await evidencia(page, "reliquia-en-lugar-del-pacto");
  });

  test("TC-517 ficha de unidad desde la cabecera y desde el despliegue, con la aflicción y lo que le queda", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const afl = afliccionDePrueba();
    const def = ctx.config.aflicciones.lista.find((a) => a.id === afl.id);
    const run = conAfliccion(nueva());
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-ficha-abrir-u1").click();
    const ficha = page.getByTestId("senda-ficha");
    // R2 (C2-02): la ficha es un popup; la unidad va en su contenido.
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-unidad", "u1");
    const linea = page.getByTestId(`senda-ficha-afliccion-${afl.id}`);
    await expect(linea).toHaveAttribute("data-restantes", String(afl.duracion));
    await expect(linea).toContainText(def?.name ?? "");
    await expect(linea).toContainText(`le quedan ${afl.duracion}`);
    await expect(linea).toContainText("mercado");
    // Los atributos «ahora» son los de unitAttrs (con reliquias y aflicciones).
    const ahora = unitAttrs(ctx, run, "u1");
    for (const a of ["ATQ", "INI", "MOV"] as const)
      await expect(page.getByTestId(`senda-ficha-attr-${a}`)).toHaveAttribute(
        "data-ahora",
        String(ahora[a]),
      );
    await expect(page.getByTestId("senda-ficha-afinidad")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await evidencia(page, "ficha-desde-la-cabecera");
    await page.getByTestId("senda-ficha-cerrar").click();
    await expect(ficha).toHaveCount(0);

    // Desde el despliegue de una batalla.
    await page.setViewportSize({ width: 1280, height: 800 });
    await reemplazar(page, victoriaSegura(conAfliccion(nueva())));
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    await page.getByTestId("senda-despliegue-ficha-u1").click();
    await expect(page.getByTestId("senda-ficha").locator(".senda-ficha")).toHaveAttribute(
      "data-unidad",
      "u1",
    );
    await expect(page.getByTestId(`senda-ficha-afliccion-${afl.id}`)).toHaveAttribute(
      "data-restantes",
      String(afl.duracion),
    );
    await evidencia(page, "ficha-desde-el-despliegue");
  });
});
