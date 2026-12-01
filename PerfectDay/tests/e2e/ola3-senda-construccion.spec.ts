// Ola 3, carril C (R3): enseñanzas en botín y mercado, enseñanzas de luz con los números de cada luz y «de noche se
// ve peor» (DEC-057, DEC-059; HU-044, HU-047). Lo esperado se lee del núcleo (runCatalog, legalActions).
import { legalActions, runCatalog } from "../../packages/senda/src/index";
import type { RunState } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  conEnsenanza,
  continuar,
  enBotinConEnsenanza,
  enFranja,
  enMercadoConEnsenanza,
  inyectar,
  leerGuardado,
  nueva,
  reemplazar,
  sendaCtx,
  sinDesplazamientoHorizontal,
  victoriaSegura,
} from "./senda-fixtures";
import { verArticulo } from "./cartucho-b";

/** Fuerza del arma enseñada (la última acción de la variante de la unidad) en el catálogo de esa luz. */
function fuerzaEnBatalla(run: RunState, key: string): { id: string; fuerza: number } {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  const cat = runCatalog(sendaCtx(), run, p.luz);
  const id = cat.units[`unit.senda_${key}`]?.actions.at(-1) ?? "";
  const w = cat.weapons[id];
  if (!w) throw new Error(`sin arma enseñada ${id}`);
  return { id, fuerza: w.strength };
}

/** Despliegue de una batalla que empieza en la franja dada, con la luz que calcula el núcleo. */
function despliegueEn(franja: "dia" | "noche", base: RunState): RunState {
  const run = victoriaSegura(enFranja(franja, base));
  if (run.pendiente?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  return run;
}

test.describe("La Senda R3: enseñanzas y luz", () => {
  test("TC-554 una unidad aprende una enseñanza en el botín y otra en el mercado, y su ficha lo muestra", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const botin = enBotinConEnsenanza();
    const p = botin.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    const i = p.opciones.findIndex((o) => o.efectos.some((e) => e.kind === "ensenanza"));
    const ef = p.opciones[i]?.efectos.find((e) => e.kind === "ensenanza");
    if (ef?.kind !== "ensenanza") throw new Error("sin enseñanza");
    const aprendiz = legalActions(ctx, botin).find(
      (a) => a.type === "elegirBotin" && a.opcionId === p.opciones[i]?.id && a.unidad,
    );
    if (aprendiz?.type !== "elegirBotin" || !aprendiz.unidad) throw new Error("nadie puede");
    await inyectar(page, botin);
    await continuar(page);
    await expect(page.getByTestId(`senda-botin-ensenanza-${i}`)).toHaveAttribute(
      "data-ensenanza",
      ef.id,
    );
    await evidencia(page, "botin-con-ensenanza");
    await page.getByTestId(`senda-botin-${i}`).click();
    await expect(page.getByTestId(`senda-botin-unidad-${aprendiz.unidad}`)).toBeEnabled();
    await page.getByTestId(`senda-botin-unidad-${aprendiz.unidad}`).click();
    await page.getByTestId("senda-botin-continuar").click();
    await expect
      .poll(async () =>
        (await leerGuardado(page)).compania
          .find((u) => u.key === aprendiz.unidad)
          ?.ensenanzas.map((e) => e.id),
      )
      .toContain(ef.id);
    await expect(page.getByTestId("senda-botin")).toHaveCount(0);
    await page.getByTestId(`senda-ficha-abrir-${aprendiz.unidad}`).click();
    await expect(page.getByTestId("senda-ficha-ensenanza-0")).toHaveAttribute("data-id", ef.id);
    await evidencia(page, "ficha-tras-el-botin");
    await page.getByTestId("senda-ficha-cerrar").click();

    // En el mercado: comprar la enseñanza para una unidad que puede aprenderla.
    const { run, articuloId } = enMercadoConEnsenanza();
    const art =
      run.pendiente?.fase === "mercado"
        ? run.pendiente.articulos.find((a) => a.id === articuloId)
        : undefined;
    const compra = legalActions(ctx, run).find(
      (a) => a.type === "comprar" && a.articuloId === articuloId && a.unidad,
    );
    if (!art?.ensenanza || compra?.type !== "comprar" || !compra.unidad)
      throw new Error("sin compra");
    await reemplazar(page, run);
    await continuar(page);
    await expect(page.getByTestId(`senda-articulo-ensenanza-${articuloId}`)).toHaveAttribute(
      "data-ensenanza",
      art.ensenanza.id,
    );
    await evidencia(page, "mercado-con-ensenanza");
    // EXP-CARTUCHO (DEC-088): elegir la unidad compra al momento, sin cesta.
    await verArticulo(page, articuloId);
    await page.getByTestId(`senda-comprar-${articuloId}`).click();
    await page.getByTestId(`senda-comprar-${articuloId}-${compra.unidad}`).click();
    await expect(page.getByTestId(`senda-articulo-vendido-${articuloId}`)).toBeVisible();
    const g = await leerGuardado(page);
    expect(g.provisiones).toBe(run.provisiones - art.coste.provisiones);
    const u = g.compania.find((x) => x.key === compra.unidad);
    expect(u?.ensenanzas.map((e) => e.id)).toContain(art.ensenanza.id);
    await page.getByTestId(`senda-ficha-abrir-${compra.unidad}`).click();
    const n = (u?.ensenanzas.length ?? 1) - 1;
    await expect(page.getByTestId(`senda-ficha-ensenanza-${n}`)).toHaveAttribute(
      "data-id",
      art.ensenanza.id,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await evidencia(page, "ficha-tras-el-mercado");
  });

  test("TC-555 [alternativo] una quinta acción aparece desactivada con su motivo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const max = ctx.config.ensenanzas.accionesMax;
    // u1 llega al máximo de acciones con armas del catálogo enseñadas.
    const llena = (run: RunState): RunState => {
      const u = run.compania[0];
      const base = u ? (ctx.catalog.units[u.unitId]?.actions.length ?? 0) : 0;
      const armas = Object.keys(ctx.catalog.weapons).sort();
      let r = run;
      for (let k = 0; k < max - base; k++) r = conEnsenanza(r, "arma", armas[k] ?? "");
      return r;
    };
    const { run, articuloId } = enMercadoConEnsenanza((e) => e.tipo !== "apoyo", llena);
    const legales = legalActions(ctx, run).filter(
      (a) => a.type === "comprar" && a.articuloId === articuloId,
    );
    expect(legales.some((a) => a.type === "comprar" && a.unidad === "u1")).toBe(false);
    await inyectar(page, run);
    await continuar(page);
    await verArticulo(page, articuloId);
    await page.getByTestId(`senda-comprar-${articuloId}`).click();
    const boton = page.getByTestId(`senda-comprar-${articuloId}-u1`);
    await expect(boton).toBeDisabled();
    await expect(boton).toHaveAttribute("data-acciones", String(max));
    const motivo = page.getByTestId(`senda-comprar-${articuloId}-motivo-u1`);
    await expect(motivo).toHaveAttribute("data-motivo", "ACCIONES_MAXIMAS");
    await expect(motivo).toContainText("máximo de acciones");
    // Las demás unidades sí pueden aprenderla.
    for (const a of legales)
      if (a.type === "comprar" && a.unidad)
        await expect(page.getByTestId(`senda-comprar-${articuloId}-${a.unidad}`)).toBeEnabled();
    await evidencia(page, "quinta-accion-desactivada");
    // La ficha cuenta las acciones con el máximo.
    await page.getByTestId("senda-ficha-abrir-u1").click();
    await expect(page.getByTestId("senda-ficha-acciones")).toHaveAttribute(
      "data-acciones",
      String(max),
    );
    await evidencia(page, "ficha-con-el-maximo");
  });

  test("TC-556 una enseñanza de luz muestra números distintos en una batalla de día y en una de noche", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const def = ctx.config.ensenanzas.deLuz.find(
      (d) => d.tipo === "arma" && d.porLuz.dia?.fuerza !== undefined && d.porLuz.noche,
    );
    if (!def) throw new Error("sin arma de luz con efecto de día y de noche");
    const base = conEnsenanza(nueva(), "arma", def.id);
    const deDia = despliegueEn("dia", base);
    const deNoche = despliegueEn("noche", base);
    expect(deDia.pendiente?.fase === "despliegue" && deDia.pendiente.luz).toBe("dia");
    expect(deNoche.pendiente?.fase === "despliegue" && deNoche.pendiente.luz).toBe("noche");
    const fDia = fuerzaEnBatalla(deDia, "u1");
    const fNoche = fuerzaEnBatalla(deNoche, "u1");
    expect(fDia.fuerza).not.toBe(fNoche.fuerza);

    await inyectar(page, deDia);
    await continuar(page);
    const linea = page.getByTestId("senda-ensenanza-batalla-u1-0");
    await expect(linea).toHaveAttribute("data-luz", "dia");
    await expect(linea).toHaveAttribute("data-id", def.id);
    await expect(linea).toContainText(`fuerza ${fDia.fuerza}`);
    await evidencia(page, "batalla-de-dia");
    // La ficha enseña los números de cada luz, leídos del catálogo de cada una.
    await page.getByTestId("senda-ficha-abrir-u1").click();
    await expect(page.getByTestId("senda-ficha-ensenanza-0-dia")).toContainText(
      `fuerza ${fDia.fuerza}`,
    );
    await expect(page.getByTestId("senda-ficha-ensenanza-0-noche")).toContainText(
      `fuerza ${fNoche.fuerza}`,
    );
    await evidencia(page, "ficha-por-luz");
    await page.getByTestId("senda-ficha-cerrar").click();

    await reemplazar(page, deNoche);
    await continuar(page);
    await expect(linea).toHaveAttribute("data-luz", "noche");
    await expect(linea).toContainText(`fuerza ${fNoche.fuerza}`);
    await evidencia(page, "batalla-de-noche");
  });

  test("TC-557 [alternativo] de noche, una unidad propia con arco muestra el aviso y su alcance reducido; de día, no", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const { desde } = ctx.config.luz.alcanceNoche;
    // Un arma de largo alcance del catálogo, enseñada a u1 (la regla vale igual para las propias).
    const arco = Object.values(ctx.catalog.weapons)
      .filter((w) => w.reach.max >= desde)
      .sort((a, b) => a.id.localeCompare(b.id))
      .find((w) => w.id.includes("bow") || w.name.toLowerCase().includes("arco"));
    if (!arco) throw new Error("sin arco de largo alcance en el catálogo");
    const base = conEnsenanza(nueva(), "arma", arco.id);
    const deNoche = despliegueEn("noche", base);
    const deDia = despliegueEn("dia", base);
    const catNoche = runCatalog(ctx, deNoche, "noche");
    const catDia = runCatalog(ctx, deNoche, "dia");
    const antes = catDia.weapons[arco.id]?.reach.max;
    const ahora = catNoche.weapons[arco.id]?.reach.max;
    expect(ahora).toBeLessThan(antes ?? 0);

    await inyectar(page, deNoche);
    await continuar(page);
    await expect(page.getByTestId("senda-alcance-noche")).toBeVisible();
    const aviso = page.getByTestId("senda-alcance-u1");
    await expect(aviso).toContainText("de noche se ve peor");
    const arma = aviso.locator(`[data-arma="${arco.id}"]`);
    await expect(arma).toHaveAttribute("data-antes", String(antes));
    await expect(arma).toHaveAttribute("data-ahora", String(ahora));
    await evidencia(page, "aviso-de-noche");

    await reemplazar(page, deDia);
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue")).toHaveAttribute("data-luz", "dia");
    await expect(page.getByTestId("senda-alcance-noche")).toHaveCount(0);
    await expect(page.getByTestId("senda-alcance-u1")).toHaveCount(0);
    await evidencia(page, "sin-aviso-de-dia");
  });
});
