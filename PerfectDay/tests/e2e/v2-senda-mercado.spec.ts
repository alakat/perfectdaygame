// La Senda v2, carril C (R2, C2-08): mercado con puestos y cesta, campamento y descanso con una marca por tramo
// (ESP-011 §5.8; BRIEF-C, regla cerrada 18: el mercado no tiene descanso; HU-049 y HU-069; DEC-065, DEC-069,
// DEC-079). Precios, tramos y plazos se leen del núcleo (`pendiente`, `restOptions`, `deadline`), no se escriben.
import {
  deadline,
  deadlineReinforcements,
  restOptions,
  type RunState,
} from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  aplicar,
  continuar,
  enMapaA,
  enParada,
  inyectar,
  leerGuardado,
  nueva,
  sendaCtx,
} from "./senda-fixtures";
import { verArticulo } from "./cartucho-b";

/** Mercado con provisiones para comprarlo todo (las provisiones del tanteo son la suma de los precios). */
function mercadoRico(): RunState {
  const tanteo = enParada("mercado");
  const tp = tanteo.pendiente;
  if (tp?.fase !== "mercado") throw new Error(`fase ${tanteo.fase}`);
  const total = tp.articulos.reduce((s, a) => s + a.coste.provisiones, 0);
  return enParada("mercado", { ...nueva(), provisiones: total });
}

test.describe("La Senda v2: mercado, campamento y descanso", () => {
  // EXP-CARTUCHO (DEC-088): sin cesta. «Comprar» cobra y entrega al momento con la acción del núcleo; no hay deshacer.
  test("TC-731 sin cesta: cada «Comprar» cobra y entrega al momento, con precio y provisiones que quedarían", async ({
    page,
    evidencia,
  }) => {
    const run = mercadoRico();
    const p = run.pendiente;
    if (p?.fase !== "mercado") throw new Error("sin mercado");
    await inyectar(page, run);
    await continuar(page);
    // Puestos por categoría en pestañas; con muerte permanente, los reclutas van los primeros. Sin descanso ni cesta.
    await expect(page.getByRole("tab").first()).toContainText("Reclutas");
    await expect(page.getByRole("tab", { selected: true })).toContainText("Reclutas");
    await expect(
      page.getByTestId("senda-mercado").locator('[data-testid^="senda-descanso"]'),
    ).toHaveCount(0);
    await expect(page.getByTestId("senda-cesta")).toHaveCount(0);
    await evidencia(page, "mercado-sin-cesta");

    const reliquia = p.articulos.find((a) => a.tipo === "reliquia" && a.disponible);
    const recluta = p.articulos.find((a) => a.tipo === "recluta" && a.disponible);
    if (!reliquia || !recluta) throw new Error("sin reliquia o recluta a la venta");
    await expect(
      // EXP-ARTE (DEC-089): el sprite del recluta es la PNG aprobada (o el lienzo procedural de respaldo).
      page.getByTestId(`senda-articulo-${recluta.id}`).locator(".c-sprite [data-arte]").first(),
    ).toBeVisible();
    await expect(page.getByTestId(`senda-articulo-quedarian-${recluta.id}`)).toHaveAttribute(
      "data-quedarian",
      String(run.provisiones - recluta.coste.provisiones),
    );
    await page.getByTestId(`senda-comprar-${recluta.id}`).click();
    await expect(page.getByTestId("senda-mercado-comprado")).toBeVisible();
    await expect
      .poll(async () => (await leerGuardado(page)).provisiones)
      .toBe(run.provisiones - recluta.coste.provisiones);
    await verArticulo(page, reliquia.id);
    await page.getByTestId(`senda-comprar-${reliquia.id}`).click();
    await expect(page.getByTestId(`senda-articulo-${reliquia.id}`)).toHaveAttribute(
      "data-vendido",
      "true",
    );
    await expect(page.getByTestId(`senda-articulo-${recluta.id}`)).toHaveAttribute(
      "data-vendido",
      "true",
    );
    const esperado = aplicar(aplicar(run, { type: "comprar", articuloId: recluta.id }), {
      type: "comprar",
      articuloId: reliquia.id,
    });
    const g = await leerGuardado(page);
    expect(g.provisiones).toBe(esperado.provisiones);
    expect(g.compania.length).toBe(esperado.compania.length);
    await expect(page.getByTestId("senda-mercado-provisiones")).toHaveText(
      String(esperado.provisiones),
    );
    await evidencia(page, "dos-compras-hechas");
  });

  test("TC-732 campamento: descansos con sus marcas, entrenar, plaza y recluta", async ({
    page,
    evidencia,
  }) => {
    const run = enParada("campamento", { ...nueva(), provisiones: 500 });
    const p = run.pendiente;
    if (p?.fase !== "campamento") throw new Error("sin campamento");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-campamento")).toBeVisible();
    for (const o of p.descansos)
      await expect(
        page.getByTestId(`senda-campamento-marcas-${o.descanso}`).locator(".senda-marca"),
      ).toHaveCount(o.coste.tramos);
    await expect(page.getByTestId("senda-campamento-ficha-entrenar")).toBeVisible();
    await expect(page.getByTestId("senda-campamento-ficha-plaza")).toHaveAttribute(
      "data-precio",
      String(p.plaza?.coste.provisiones ?? ""),
    );
    if (p.recluta) await expect(page.getByTestId("senda-campamento-ficha-recluta")).toBeVisible();
    await evidencia(page, "campamento");
    // Comprar la plaza (con su confirmación) y después descansar.
    await page.getByTestId("senda-campamento-plaza").click();
    await page.getByTestId("plaza-confirmar-comprar").click();
    await expect.poll(async () => (await leerGuardado(page)).plazas).toBe(run.plazas + 1);
    const descanso = p.descansos.find((o) => o.disponible);
    if (!descanso) throw new Error("sin descanso disponible");
    await page.getByTestId(`senda-campamento-${descanso.descanso}`).click();
    await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("campamento");
    await evidencia(page, "plaza-y-descanso");
  });

  test("TC-733 descanso al raso: una marca por tramo, hasta qué momento y cuántos tramos de plazo quedarían", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = nueva();
    const opciones = restOptions(ctx, run);
    const plazo = deadline(ctx, run);
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-descansar").click();
    await expect(page.getByTestId("senda-descansar-pantalla")).toBeVisible();
    for (const o of opciones) {
      const ficha = page.getByTestId(`senda-descanso-ficha-${o.descanso}`);
      await expect(
        page.getByTestId(`senda-descanso-marcas-${o.descanso}`).locator(".senda-marca"),
      ).toHaveCount(o.coste.tramos);
      await expect(page.getByTestId(`senda-descanso-plazo-${o.descanso}`)).toContainText(
        `Quedarían ${plazo - o.hasta} tramos de plazo`,
      );
      await ficha.hover();
      await expect(page.getByTestId("reloj-tramos")).toHaveAttribute(
        "data-llegada",
        String(o.hasta),
      );
      await expect(ficha).toHaveAttribute("data-vence", "false");
    }
    await evidencia(page, "descansos-con-marcas");
    // Un descanso sin riesgo de mal encuentro: el reloj llega a su «hasta».
    const acampar = opciones.find((o) => o.disponible && o.riesgo === 0);
    if (!acampar) throw new Error("sin descanso seguro");
    await page.getByTestId(`senda-descanso-${acampar.descanso}`).click();
    await expect.poll(async () => (await leerGuardado(page)).reloj).toBe(acampar.hasta);
    await evidencia(page, "tras-acampar");
  });

  test("TC-734 [alternativo] compra que ya no alcanza; puesto vacío; descanso que hace vencer el plazo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // Cesta que no alcanza: dos artículos que se pueden pagar por separado pero no juntos.
    const rico = mercadoRico();
    const rp = rico.pendiente;
    if (rp?.fase !== "mercado") throw new Error("sin mercado");
    const [a, b] = rp.articulos.filter(
      (x) =>
        x.disponible &&
        !x.pideUnidad &&
        x.tipo !== "quitarMaldicion" &&
        x.tipo !== "quitarAfliccion" &&
        x.tipo !== "plaza",
    );
    if (!a || !b) throw new Error("faltan artículos sin destinatario");
    const justo = enParada("mercado", {
      ...nueva(),
      provisiones: a.coste.provisiones + b.coste.provisiones - 1,
    });
    const jp = justo.pendiente;
    if (jp?.fase !== "mercado") throw new Error("sin mercado");
    // Sin enseñanzas a la venta: el puesto dice «Hoy no hay».
    const sinEnsenanzas: RunState = {
      ...justo,
      pendiente: { ...jp, articulos: jp.articulos.filter((x) => x.tipo !== "ensenanza") },
    };
    await inyectar(page, sinEnsenanzas);
    await continuar(page);
    await expect(page.getByTestId("senda-puesto-vacio-ensenanzas")).toHaveText("Hoy no hay");
    // EXP-CARTUCHO (DEC-088): sin cesta. Comprar el primero lo cobra al momento; el segundo ya no alcanza y su
    // botón se apaga con el motivo y lo que falta.
    await verArticulo(page, a.id);
    await page.getByTestId(`senda-comprar-${a.id}`).click();
    await expect(page.getByTestId(`senda-articulo-${a.id}`)).toHaveAttribute(
      "data-vendido",
      "true",
    );
    expect((await leerGuardado(page)).provisiones).toBe(b.coste.provisiones - 1);
    await verArticulo(page, b.id);
    await expect(page.getByTestId(`senda-comprar-${b.id}`)).toBeDisabled();
    await expect(page.getByTestId(`senda-articulo-motivo-${b.id}`)).toContainText("Faltan 1");
    await evidencia(page, "compra-detenida");

    // Descanso que hace vencer el plazo: aviso en rojo con los refuerzos y confirmación.
    const base = nueva(20261120);
    const plazo = deadline(ctx, base);
    const run = enMapaA(plazo - 1, base);
    const vencen = restOptions(ctx, run).filter((x) => x.disponible && x.hasta > plazo);
    const o = vencen.find((x) => x.riesgo === 0) ?? vencen[0];
    if (!o) throw new Error("ningún descanso pasa del plazo");
    const otra = await page.context().browser()?.newContext();
    if (!otra) throw new Error("sin navegador");
    const pagina = await otra.newPage();
    await inyectar(pagina, run);
    await pagina.goto(`${new URL(page.url()).origin}/?modo=senda&anim=0&ia=0`);
    await pagina.getByTestId("senda-continuar").click();
    await pagina.getByTestId("senda-descansar").click();
    const aviso = pagina.getByTestId(`senda-descanso-vence-${o.descanso}`);
    await expect(aviso).toHaveAttribute(
      "data-refuerzos",
      String(deadlineReinforcements(ctx, run, o.hasta)),
    );
    await expect(pagina.getByTestId(`senda-descanso-plazo-${o.descanso}`)).toContainText(
      "después del plazo",
    );
    await evidencia(pagina, "descanso-que-vence-el-plazo");
    await pagina.getByTestId(`senda-descanso-${o.descanso}`).click();
    await expect(pagina.getByTestId(`senda-descanso-confirmar-${o.descanso}`)).toBeVisible();
    await evidencia(pagina, "confirmar-descanso");
    await pagina.getByTestId(`senda-descanso-confirmar-no-${o.descanso}`).click();
    expect((await leerGuardado(pagina)).reloj).toBe(run.reloj);
    await pagina.getByTestId(`senda-descanso-${o.descanso}`).click();
    await pagina.getByTestId(`senda-descanso-confirmar-si-${o.descanso}`).click();
    // El descanso se aplica (o lo interrumpe un mal encuentro al raso, que lo deja en curso).
    await expect
      .poll(async () => {
        const g = await leerGuardado(pagina);
        return g.reloj !== run.reloj || g.fase === "malEncuentro";
      })
      .toBe(true);
    await evidencia(pagina, "descanso-hecho");
    await otra.close();
  });
});
