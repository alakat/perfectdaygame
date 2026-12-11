// La Senda v2, carril C (R2, C2-02): ficha de unidad en un popup de tres columnas (ESP-011 §5.2; BRIEF-C, reglas
// cerradas 11 y 17). Atributos con `attrBreakdown` (base, una ficha por ajuste y el efectivo, que es el de
// `unitAttrs`); acciones con daño y acierto contra el rival tipo (`typicalRival`: un soldado de rango 1, también
// para una unidad de rango 4). La ficha de una rival sale de `rivalCatalog`, sin Experiencia ni historial.
import { ATTRS } from "../../packages/content/src/index";
import {
  arrivals,
  attrBreakdown,
  rivalCatalog,
  typicalRival,
  unitAttrs,
} from "../../packages/senda/src/index";
import { expectedStrike } from "../../apps/client/src/editor/preview";
import { expect, test } from "./evidence";
import { conRivalQue, continuar, elegirParada, inyectar, nueva, sendaCtx } from "./senda-fixtures";
import { abrirCompania } from "./cartucho-b";

test.describe("La Senda v2: ficha de unidad", () => {
  test("TC-713 ficha propia: desglose de atributos, acciones contra el rival tipo y flechas", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const base = nueva();
    // Una reliquia de atributo para toda la compañía, para que haya fichas de ajuste; la primera unidad, de rango 4.
    const reliquia = ctx.config.reliquias.lista.find(
      (r) =>
        r.clase === "reliquia" &&
        r.efectos.some((e) => e.kind === "atributo" && e.filtro.kind === "todas"),
    );
    if (!reliquia) throw new Error("sin reliquia de atributo");
    const u0 = base.compania[0];
    if (!u0) throw new Error("sin unidades");
    const run = {
      ...base,
      reliquias: [reliquia.id],
      compania: base.compania.map((u, i) => (i === 0 ? { ...u, rank: 4 } : u)),
    };
    await inyectar(page, run);
    await continuar(page);
    await abrirCompania(page); // EXP-CARTUCHO: la compañía, en su ventana
    await page.getByTestId(`senda-tarjeta-${u0.key}`).click();
    const ficha = page.getByTestId("senda-ficha");
    await expect(ficha).toBeVisible();
    await expect(ficha.getByTestId("senda-ficha-rango")).toHaveAttribute("data-rango", "4");
    // Atributos: base, fichas de ajuste y efectivo de unitAttrs.
    const efectivos = unitAttrs(ctx, run, u0.key);
    const desglose = attrBreakdown(ctx, run, u0.key);
    for (const a of ATTRS) {
      const fila = ficha.getByTestId(`senda-ficha-attr-${a}`);
      await expect(fila).toHaveAttribute("data-efectivo", String(efectivos[a]));
      await expect(fila).toHaveAttribute("data-base", String(desglose[a].base));
      await expect(fila.locator("[data-causa]")).toHaveCount(desglose[a].ajustes.length);
    }
    const conAjuste = ATTRS.find((a) => desglose[a].ajustes.some((x) => x.origen === reliquia.id));
    if (!conAjuste) throw new Error("la reliquia no ajusta ningún atributo");
    await expect(
      ficha.getByTestId(`senda-ficha-attr-${conAjuste}`).locator(`[data-origen="${reliquia.id}"]`),
    ).toContainText(reliquia.name);
    // Acciones contra el rival tipo: un soldado de rango 1 aunque la unidad sea de rango 4.
    const tipo = typicalRival(ctx);
    expect(tipo.rank).toBe(1);
    const rt = ficha.getByTestId("senda-ficha-rival-tipo");
    await expect(rt).toHaveAttribute("data-unidad", tipo.unitId);
    await expect(rt).toHaveAttribute("data-rango", "1");
    await expect(rt).toContainText(`contra un ${tipo.unit.name} de rango 1`);
    const cat = rivalCatalog(ctx);
    const armaId = cat.units[u0.unitId]?.actions.find((id) => cat.weapons[id]);
    const arma = armaId ? cat.weapons[armaId] : undefined;
    if (!armaId || !arma) throw new Error("sin arma");
    const esperado = expectedStrike(arma, efectivos, tipo.attrs, cat.rules.damageScale);
    await expect(ficha.getByTestId(`senda-ficha-accion-${armaId}`)).toHaveAttribute(
      "data-danio",
      esperado.expected.toFixed(2),
    );
    await expect(ficha.getByTestId(`senda-ficha-alcance-${armaId}`)).toBeVisible();
    await expect(ficha.getByTestId("senda-ficha-ser-acertada")).toBeVisible();
    // Afinidad: las cuatro franjas, con la de ahora marcada; huecos vacíos con su texto.
    await expect(ficha.locator('[data-testid^="senda-ficha-franja-"]')).toHaveCount(4);
    await expect(
      ficha.locator('[data-testid^="senda-ficha-franja-"][data-actual="true"]'),
    ).toHaveCount(1);
    await expect(ficha.getByTestId("senda-ficha-hueco-accion").first()).toHaveText(
      "Hueco libre: admite una enseñanza",
    );
    await evidencia(page, "ficha-propia");
    // Flechas: pasa a la siguiente unidad de la compañía.
    const u1 = run.compania[1];
    if (u1) {
      await ficha.getByTestId("senda-ficha-siguiente").click();
      await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-unidad", u1.key);
      await evidencia(page, "ficha-siguiente");
    }
    await ficha.getByTestId("senda-ficha-cerrar").click();
    await expect(ficha).toHaveCount(0);
    await evidencia(page, "ficha-cerrada");
  });

  test("TC-714 ficha de una unidad rival: atributos de su arquetipo y acciones, sin Experiencia ni historial", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = conRivalQue((r) => (r.asaltos[0]?.units.length ?? 0) > 0);
    const l = arrivals(ctx, run)[0];
    const u = l?.rival?.asaltos[0]?.units[0];
    if (!l || !u) throw new Error("sin rival");
    const def = rivalCatalog(ctx).units[u.unitId];
    if (!def) throw new Error("arquetipo desconocido");
    await inyectar(page, run);
    await continuar(page);
    await elegirParada(page, l.paradaId);
    await page.getByTestId("senda-detalle-asaltos-1-0").getByRole("button").click();
    const ficha = page.getByTestId("senda-ficha");
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-bando", "rival");
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-unidad", u.unitId);
    await expect(ficha.getByTestId("senda-ficha-rango")).toHaveAttribute(
      "data-rango",
      String(u.rank),
    );
    for (const a of ATTRS)
      await expect(ficha.getByTestId(`senda-ficha-attr-${a}`)).toHaveAttribute(
        "data-efectivo",
        String(def.baseAttrs[a]),
      );
    await expect(ficha.getByTestId("senda-ficha-rival-nota")).toBeVisible();
    await expect(ficha.getByTestId("senda-ficha-exp")).toHaveCount(0);
    await expect(ficha.getByTestId("senda-ficha-historial")).toHaveCount(0);
    await expect(ficha.getByTestId("senda-ficha-siguiente")).toHaveCount(0);
    await expect(ficha.locator('[data-testid^="senda-ficha-accion-"]')).toHaveCount(
      new Set(def.actions).size,
    );
    await evidencia(page, "ficha-rival");
    await page.keyboard.press("Escape");
    await expect(ficha).toHaveCount(0);
    await evidencia(page, "ficha-rival-cerrada");
  });
});
