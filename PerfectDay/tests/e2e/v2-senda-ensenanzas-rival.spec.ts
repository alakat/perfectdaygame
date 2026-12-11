// La Senda v2, carril C (R3, C3-05): enseñanzas de rival en la interfaz (ESP-010 §4.9; ESP-012 §4.4, regla 13;
// HU-068). La recompensa de élite y jefe trae la carta «Trofeo» con «Lo llevaba: …» (de `OpcionPendiente.descripcion`)
// y los números de la pieza; el mercado marca su oferta de rival; la ficha nombra la enseñanza aprendida.
import { describirEnsenanza, numerosEnsenanza } from "../../apps/client/src/game/senda/ensenanzas";
import { expect, test } from "./evidence";
import {
  continuar,
  enBotinConTrofeo,
  enBotinSinTrofeo,
  enMercadoDeRival,
  inyectar,
  leerGuardado,
  reemplazar,
  sendaCtx,
  sinHuecosDeAccion,
} from "./senda-fixtures";
import { abrirCompania } from "./cartucho-b";

test.describe("La Senda v2: enseñanzas de rival", () => {
  test("TC-788 la élite deja un trofeo con quién lo llevaba; aprenderlo lo pone en la ficha y el mercado marca la oferta de rival", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = enBotinConTrofeo();
    const p = run.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    const i = p.opciones.findIndex((o) => o.id === "trofeo");
    const trofeo = p.opciones[i];
    const ef = trofeo?.efectos.find((e) => e.kind === "ensenanza");
    if (!trofeo || ef?.kind !== "ensenanza" || ef.tipo === "azar") throw new Error("sin trofeo");
    const id = ef.id;
    const config = ctx.config;
    await inyectar(page, run);
    await continuar(page);
    const carta = page.getByTestId(`senda-botin-ficha-${i}`);
    await expect(carta).toHaveAttribute("data-trofeo", "true");
    // La carta «Trofeo»: va la última, dice quién la llevaba y enseña sus números.
    expect(i).toBe(p.opciones.length - 1);
    await expect(page.getByTestId(`senda-botin-trofeo-${i}`)).toContainText("Trofeo");
    const detalle = page.getByTestId(`senda-botin-ensenanza-${i}`);
    await expect(detalle).toHaveAttribute("data-rival", "true");
    await expect(page.getByTestId(`senda-botin-ensenanza-${i}-rival`)).toContainText(
      trofeo.descripcion,
    );
    expect(trofeo.descripcion).toMatch(/^Lo llevaba: /);
    await expect(detalle).toContainText(describirEnsenanza(ctx, config, ef.tipo, id));
    await expect(page.getByTestId(`senda-botin-ensenanza-${i}-numeros`)).toHaveAttribute(
      "data-numeros",
      numerosEnsenanza(ctx, id),
    );
    await evidencia(page, "trofeo-en-la-recompensa");

    // Elegir el trofeo y la unidad que lo aprende (las válidas salen de legalActions).
    await page.getByTestId(`senda-botin-${i}`).click();
    const unidad = page.locator('[data-testid^="senda-botin-unidad-u"]:enabled').first();
    const key = ((await unidad.getAttribute("data-testid")) ?? "").replace(
      "senda-botin-unidad-",
      "",
    );
    await unidad.click();
    await evidencia(page, "trofeo-elegido");
    await page.getByTestId("senda-botin-continuar").click();
    await expect
      .poll(async () => (await leerGuardado(page)).pendiente?.fase ?? "")
      .not.toBe("botin");
    const tras = await leerGuardado(page);
    const aprendiz = tras.compania.find((u) => u.key === key);
    expect(aprendiz?.ensenanzas.some((e) => e.id === id)).toBe(true);
    expect(tras.ensenanzasVistas).toContain(id);

    // La ficha la nombra como enseñanza de rival, con sus números en la batalla.
    await reemplazar(page, { ...tras, fase: "mapa", pendiente: null });
    await continuar(page);
    await abrirCompania(page); // EXP-CARTUCHO: la compañía, en su ventana
    await page.getByTestId(`senda-tarjeta-${key}`).click();
    const n = (aprendiz?.ensenanzas.length ?? 1) - 1;
    const enFicha = page.getByTestId(`senda-ficha-ensenanza-${n}`);
    await expect(enFicha).toHaveAttribute("data-id", id);
    await expect(enFicha).toContainText(describirEnsenanza(ctx, config, ef.tipo, id));
    await expect(page.getByTestId(`senda-ficha-ensenanza-${n}-dia`)).not.toHaveAttribute(
      "data-numeros",
      "",
    );
    await evidencia(page, "ficha-con-la-ensenanza-de-rival");
    await page.keyboard.press("Escape");

    // Mercado del acto `actoMercado` con la enseñanza vista: la oferta de rival se marca como tal.
    const m = enMercadoDeRival([id]);
    await reemplazar(page, m.run);
    await continuar(page);
    const articulo = page.getByTestId(`senda-articulo-${m.articuloId}`);
    await expect(articulo).toHaveAttribute("data-tipo", "ensenanza");
    await expect(page.getByTestId(`senda-articulo-ensenanza-${m.articuloId}`)).toHaveAttribute(
      "data-rival",
      "true",
    );
    await expect(page.getByTestId(`senda-articulo-ensenanza-${m.articuloId}-rival`)).toContainText(
      "Enseñanza de rival",
    );
    await evidencia(page, "oferta-de-rival-en-el-mercado");
  });

  test("TC-789 [alternativo] sin ninguna unidad con hueco de acción el trofeo no se puede elegir; sin enseñanzas en el rival no hay trofeo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = enBotinConTrofeo(sinHuecosDeAccion, ["arma", "hechizo"]);
    const p = run.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    const i = p.opciones.findIndex((o) => o.id === "trofeo");
    const trofeo = p.opciones[i];
    if (!trofeo) throw new Error("sin trofeo");
    const ef = trofeo.efectos.find((e) => e.kind === "ensenanza");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId(`senda-botin-ficha-${i}`)).toHaveAttribute("data-trofeo", "true");
    await expect(page.getByTestId(`senda-botin-${i}`)).toBeDisabled();
    // Un apoyo siempre cabe (sustituye): el trofeo de este caso es un arma o un hechizo, que necesitan un hueco.
    expect(ef?.kind === "ensenanza" && ef.tipo !== "apoyo").toBe(true);
    const aviso = trofeo.disponible
      ? page.getByTestId(`senda-botin-sin-unidades-${i}`)
      : page.getByTestId(`senda-botin-motivo-${i}`);
    await expect(aviso).toContainText(
      `Ninguna unidad tiene un hueco de acción libre (máximo ${ctx.config.ensenanzas.accionesMax})`,
    );
    await expect(page.getByTestId("senda-botin-continuar")).toHaveCount(0);
    await evidencia(page, "trofeo-sin-hueco");

    // Una élite cuyo rival no llevaba ninguna enseñanza de rival: no hay carta «Trofeo».
    const sin = enBotinSinTrofeo();
    await reemplazar(page, sin);
    await continuar(page);
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    await expect(page.locator('[data-trofeo="true"]')).toHaveCount(0);
    await expect(page.locator('[data-testid^="senda-botin-trofeo-"]')).toHaveCount(0);
    await evidencia(page, "elite-sin-trofeo");
  });
});
