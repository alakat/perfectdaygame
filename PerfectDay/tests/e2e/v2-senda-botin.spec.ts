// La Senda v2, carril C (R2, C2-07): botín y Experiencia en una sola pantalla (ESP-011 §5.8; HU-050 y HU-068;
// DEC-066, DEC-079). La Experiencia arriba (lo que tenía y lo ganado), el botín abajo con «qué pasaría» (la opción
// aplicada a una copia con applyAction, sin guardarla) y el informe de la batalla en un desplegable. «Continuar»
// solo aparece con una carta elegida.
import type { Page } from "@playwright/test";
import {
  applyAction,
  legalActions,
  unitMaxPv,
  type RunState,
} from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  batallaTerminada,
  continuar,
  enBotin,
  inyectar,
  inyectarBatalla,
  leerGuardado,
  sendaCtx,
} from "./senda-fixtures";

const CARGA = { timeout: 60_000 };

/** Primera unidad (en el orden de la compañía) que admite la opción, según legalActions. */
function primeraValida(run: RunState, opcionId: string): string | undefined {
  const legales = legalActions(sendaCtx(), run);
  return run.compania.find((u) =>
    legales.some((a) => a.type === "elegirBotin" && a.opcionId === opcionId && a.unidad === u.key),
  )?.key;
}

/** Botín con la opción «Experiencia» a una unidad elegida en primer lugar y todas como participantes. */
function botinConExperiencia(): RunState {
  const def = sendaCtx().config.botin.tabla.find((t) =>
    t.efectos.some((e) => e.kind === "experiencia" && e.a === "elegida"),
  );
  if (!def) throw new Error("sin botín de Experiencia");
  const botin = enBotin();
  const p = botin.pendiente;
  if (p?.fase !== "botin") throw new Error("sin botín");
  return {
    ...botin,
    pendiente: {
      ...p,
      participantes: botin.compania.map((u) => u.key),
      opciones: [
        {
          id: def.id,
          texto: def.name,
          descripcion: def.description,
          coste: { provisiones: 0, tramos: 0 },
          efectos: def.efectos,
          pideUnidad: true,
          disponible: true,
          motivo: null,
        },
        ...p.opciones.filter((o) => o.id !== def.id),
      ],
    },
  };
}

async function elegirPrimeraCarta(page: Page, run: RunState): Promise<void> {
  const p = run.pendiente;
  if (p?.fase !== "botin") throw new Error("sin botín");
  const i = p.opciones.findIndex(
    (o) => o.disponible && (!o.pideUnidad || primeraValida(run, o.id)),
  );
  const o = p.opciones[i];
  if (!o) throw new Error("ninguna carta se puede elegir");
  await page.getByTestId(`senda-botin-${i}`).click();
  if (o.pideUnidad) {
    const u = primeraValida(run, o.id);
    await page.getByTestId(`senda-botin-unidad-${u}`).click();
  }
  await page.getByTestId("senda-botin-continuar").click();
}

test.describe("La Senda v2: botín y Experiencia", () => {
  test("TC-728 tras ganar, la Experiencia y el botín están en una sola pantalla; el informe va en un desplegable y se retoma tras recargar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada && r.caidas.length === 0);
    await inyectarBatalla(page, b);
    await continuar(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
    await evidencia(page, "batalla-terminada");
    await page.getByTestId("nueva-partida").click();
    const tras = page.getByTestId("senda-tras");
    await expect(tras).toHaveAttribute("data-ganada", "true");
    // Experiencia arriba y botín abajo, en la misma pantalla.
    const exp = tras.getByTestId("senda-tras-experiencia");
    const botin = tras.getByTestId("senda-botin");
    await expect(exp).toBeVisible();
    await expect(botin).toBeVisible();
    const yExp = (await exp.boundingBox())?.y ?? 0;
    const yBotin = (await botin.boundingBox())?.y ?? 0;
    expect(yExp).toBeLessThan(yBotin);
    await expect(page.getByTestId("senda-tras-continuar")).toHaveCount(0);
    // Cada unidad: lo que tenía + lo ganado = lo que tiene.
    const g = await leerGuardado(page);
    expect(g.fase).toBe("botin");
    for (const u of g.compania) {
      const gana = page.getByTestId(`senda-tras-exp-${u.key}`);
      if ((await gana.count()) === 0) {
        await expect(page.getByTestId(`senda-tras-sin-exp-${u.key}`)).toHaveAttribute(
          "data-motivo",
          /.+/,
        );
        continue;
      }
      const antes = Number(await gana.getAttribute("data-antes"));
      const total = Number(await gana.getAttribute("data-total"));
      expect(antes + total).toBe(u.experiencia);
      await expect(gana).toHaveAttribute("data-despues", String(u.experiencia));
      await expect(gana.getByRole("meter")).toHaveAttribute("aria-valuenow", String(u.experiencia));
    }
    // El informe de la batalla está plegado y se despliega.
    const informe = page.getByTestId("senda-tras-informe");
    await expect(informe).not.toHaveAttribute("open", /.*/);
    await expect(page.getByTestId("informe-batalla")).toBeHidden();
    await evidencia(page, "botin-y-experiencia");
    await informe.locator("summary").click();
    await expect(page.getByTestId("informe-batalla")).toBeVisible();
    await evidencia(page, "informe-desplegado");

    // Recargar en el botín: la Experiencia sale de la crónica de la senda; el informe detallado ya no está.
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-tras-experiencia")).toBeVisible();
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    await page.getByTestId("senda-tras-informe").locator("summary").click();
    await expect(page.getByTestId("senda-tras-sin-informe")).toBeVisible();
    await evidencia(page, "botin-tras-recargar");

    await elegirPrimeraCarta(page, g);
    await expect(page.getByTestId("senda-tras")).toHaveCount(0);
    expect((await leerGuardado(page)).fase).not.toBe("botin");
    await evidencia(page, "despues-del-botin");
  });

  test("TC-729 «qué pasaría» enseña el efecto exacto de cada carta sobre la compañía sin aplicarlo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = botinConExperiencia();
    const p = run.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    await expect(page.getByTestId("senda-botin-que-pasaria-vacio")).toBeVisible();
    await evidencia(page, "botin-sin-elegir");
    let comprobadas = 0;
    for (const [i, o] of p.opciones.entries()) {
      if (!o.disponible) continue;
      const unidad = o.pideUnidad ? primeraValida(run, o.id) : undefined;
      if (o.pideUnidad && !unidad) continue;
      const r = applyAction(
        ctx,
        run,
        unidad
          ? { type: "elegirBotin", opcionId: o.id, unidad }
          : { type: "elegirBotin", opcionId: o.id },
      );
      if (!r.ok) continue;
      await page.getByTestId(`senda-botin-ficha-${i}`).hover();
      const qp = page.getByTestId("senda-botin-que-pasaria");
      await expect(qp).toHaveAttribute("data-ok", "true");
      if (r.run.provisiones !== run.provisiones)
        await expect(qp.getByTestId("senda-botin-que-pasaria-provisiones")).toContainText(
          `${run.provisiones} → ${r.run.provisiones}`,
        );
      for (const u of r.run.compania) {
        const a = run.compania.find((x) => x.key === u.key);
        const linea = qp.getByTestId(`senda-botin-que-pasaria-unidad-${u.key}`);
        if (!a) {
          await expect(linea).toContainText("se une a la compañía");
          continue;
        }
        if (a.pv !== u.pv)
          await expect(linea).toContainText(
            `PV ${a.pv}/${unitMaxPv(ctx, run, a.key)} → ${u.pv}/${unitMaxPv(ctx, r.run, u.key)}`,
          );
        if (a.experiencia !== u.experiencia)
          // P-04: «acumulada + ganada → total/umbral» (y si asciende).
          await expect(linea).toContainText(
            `Experiencia ${a.experiencia} + ${u.experiencia - a.experiencia} → ${u.experiencia}`,
          );
      }
      for (const id of r.run.reliquias.filter((x) => !run.reliquias.includes(x)))
        await expect(qp.getByTestId(`senda-botin-que-pasaria-reliquia-${id}`)).toBeVisible();
      await evidencia(page, `que-pasaria-${o.id}`);
      comprobadas++;
    }
    expect(comprobadas).toBeGreaterThan(0);
    // La opción de Experiencia a la unidad elegida: al elegir otra unidad, «qué pasaría» habla de esa.
    const exp = p.opciones[0];
    const segunda = run.compania[1]?.key;
    if (!exp || !segunda) throw new Error("sin segunda unidad");
    await page.getByTestId("senda-botin-0").click();
    await page.getByTestId(`senda-botin-unidad-${segunda}`).click();
    await page.mouse.move(0, 0);
    await expect(page.getByTestId(`senda-botin-que-pasaria-unidad-${segunda}`)).toContainText(
      "Experiencia",
    );
    await evidencia(page, "que-pasaria-con-unidad-elegida");
    // Nada se ha aplicado: el guardado sigue siendo el del botín.
    const g = await leerGuardado(page);
    expect(g.fase).toBe("botin");
    expect(g.provisiones).toBe(run.provisiones);
    expect(g.compania.map((u) => [u.pv, u.experiencia])).toEqual(
      run.compania.map((u) => [u.pv, u.experiencia]),
    );
  });

  test("TC-730 [alternativo] sin carta elegida (o sin su unidad) no se continúa, y recargar no aplica nada", async ({
    page,
    evidencia,
  }) => {
    const run = botinConExperiencia();
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    await expect(page.getByTestId("senda-botin-continuar")).toHaveCount(0);
    await expect(page.getByTestId("senda-botin-sin-eleccion")).toHaveText(
      "Elige una carta para continuar.",
    );
    await evidencia(page, "sin-carta");
    // La carta de Experiencia pide unidad: elegida la carta, aún falta la unidad.
    await page.getByTestId("senda-botin-0").click();
    await expect(page.getByTestId("senda-botin-0")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("senda-botin-continuar")).toHaveCount(0);
    await expect(page.getByTestId("senda-botin-sin-eleccion")).toContainText("Elige la unidad");
    await evidencia(page, "carta-sin-unidad");
    const u = run.compania[0]?.key;
    await page.getByTestId(`senda-botin-unidad-${u}`).click();
    await expect(page.getByTestId("senda-botin-continuar")).toBeVisible();
    await evidencia(page, "carta-y-unidad");
    // Recargar sin continuar: nada se ha aplicado y el botín sigue pendiente.
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-botin-continuar")).toHaveCount(0);
    const g = await leerGuardado(page);
    expect(g.fase).toBe("botin");
    expect(g.compania.map((x) => x.experiencia)).toEqual(run.compania.map((x) => x.experiencia));
    await evidencia(page, "recargado-sin-aplicar");
  });
});
