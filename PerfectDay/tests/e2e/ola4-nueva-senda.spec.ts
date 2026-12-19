// Ola 4, P-13 (DEC-110 propuesta): «Nueva senda» con aspecto de videojuego. Inicio de La Senda sobre la escena de
// portada y «Elige tu compañía» del mockup D: diorama con las minis de la elegida, lista de compañías con su fila,
// barra con modo, semilla, ascensión (◀ ▶), Volver y Empezar. TC-1100..TC-1103.
import type { Page } from "@playwright/test";
import { createRun } from "../../packages/senda/src/index";
import { PANTALLAS, expect, quieto, test } from "./ola4";
import {
  RAPIDO,
  cronicaCon,
  desbloqueoDeAscension,
  inyectarCronica,
  leerGuardado,
  sendaCtx,
} from "./senda-fixtures";

const CARGA = { timeout: 60_000 };

/** Nada se sale por los lados ni por abajo: la página no hace scroll y la barra se ve entera. */
async function cabeEnPantalla(page: Page): Promise<void> {
  const r = await page.evaluate(() => ({
    sx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    sy: document.documentElement.scrollHeight - document.documentElement.clientHeight,
  }));
  expect(r.sx).toBeLessThanOrEqual(1);
  expect(r.sy).toBeLessThanOrEqual(1);
  const v = page.viewportSize();
  const b = await page.getByTestId("senda-empezar").boundingBox();
  expect(b).not.toBeNull();
  expect((b?.y ?? 0) + (b?.height ?? 0)).toBeLessThanOrEqual(v?.height ?? 0);
}

test.describe("Ola 4 · P-13 Nueva senda", () => {
  for (const tam of PANTALLAS)
    test(`TC-1100 nueva senda como videojuego a ${tam.width}×${tam.height}: diorama, lista y Empezar`, async ({
      page,
      evidencia,
    }) => {
      const ctx = sendaCtx();
      await page.setViewportSize(tam);
      await page.goto(`/?modo=senda&semilla=433271&${RAPIDO}`);
      await expect(page.getByTestId("senda-inicio")).toBeVisible(CARGA);
      await expect(page.locator('[data-escena="escena-portada"]')).toHaveCount(1);
      await quieto(page);
      await evidencia(page, `inicio-${tam.width}`);
      await page.getByTestId("senda-nueva").click();
      const pantalla = page.getByTestId("senda-companias");
      await expect(pantalla).toBeVisible();
      // La primera compañía disponible viene elegida: su fila lleva la flecha y el diorama sus minis.
      await expect(pantalla).toHaveAttribute("data-elegida", "guardia");
      await expect(page.getByTestId("senda-compania-ficha-guardia")).toHaveAttribute(
        "data-seleccionada",
        "true",
      );
      const guardia = ctx.config.companias.find((c) => c.id === "guardia");
      await expect(page.locator('[data-testid^="senda-diorama-unidad-"]')).toHaveCount(
        guardia?.units.length ?? 0,
      );
      await expect(page.getByTestId("senda-compania-diorama")).toHaveAttribute(
        "data-arte",
        "assets",
      );
      await quieto(page);
      await cabeEnPantalla(page);
      await evidencia(page, `compania-guardia-${tam.width}`);
      // Elegir otra compañía cambia el diorama y las provisiones, sin empezar.
      await page.getByTestId("senda-compania-cazadores").click();
      await expect(pantalla).toHaveAttribute("data-elegida", "cazadores");
      const r = createRun(ctx, { seed: 433271, companyId: "cazadores", muertePermanente: true });
      if (!r.ok) throw new Error(r.code);
      await expect(page.getByTestId("senda-compania-oro")).toHaveAttribute(
        "data-valor",
        String(r.run.provisiones),
      );
      await expect(page.locator('[data-testid^="senda-diorama-unidad-"]').first()).toHaveAttribute(
        "data-unidad",
        r.run.compania[0]?.unitId ?? "",
      );
      await quieto(page);
      await evidencia(page, `compania-cazadores-${tam.width}`);
      await page.getByTestId("senda-empezar").click();
      await expect(page.getByTestId("senda-mapa")).toBeVisible(CARGA);
      const run = await leerGuardado(page);
      expect(run.companyId).toBe("cazadores");
      expect(run.seed).toBe(433271);
      expect(run.muertePermanente).toBe(true);
    });

  test("TC-1101 teclado: ↓ cambia de compañía, → sube la ascensión, Intro empieza y Esc vuelve", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[0]);
    await inyectarCronica(page, cronicaCon([desbloqueoDeAscension(1)]));
    await page.goto(`/?modo=senda&semilla=77&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    const pantalla = page.getByTestId("senda-companias");
    await expect(pantalla).toHaveAttribute("data-elegida", "guardia");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    await page.getByTestId("senda-nueva").click();
    await page.locator("body").focus();
    await page.keyboard.press("ArrowDown");
    await expect(pantalla).toHaveAttribute("data-elegida", "cazadores");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("senda-ascension")).toHaveAttribute("data-nivel", "1");
    await expect(page.getByTestId("senda-ascension-nombre")).not.toHaveText("Sin ascensión");
    await quieto(page);
    await evidencia(page, "teclado-cazadores-ascension-1");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("senda-mapa")).toBeVisible(CARGA);
    const run = await leerGuardado(page);
    expect(run.companyId).toBe("cazadores");
    expect(run.ascension).toBe(1);
  });

  test("TC-1102 [alternativo] compañías bloqueadas: candado, requisito a la vista y no se pueden elegir", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    await page.setViewportSize(PANTALLAS[0]);
    await page.goto(`/?modo=senda&semilla=5&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    const bloqueadas = ctx.config.companias.filter((c) => c.desbloqueo);
    expect(bloqueadas.length).toBeGreaterThan(0);
    for (const c of bloqueadas) {
      await expect(page.getByTestId(`senda-compania-ficha-${c.id}`)).toHaveAttribute(
        "data-bloqueada",
        "true",
      );
      await expect(page.getByTestId(`senda-compania-${c.id}`)).toBeDisabled();
      const req = ctx.config.desbloqueos.find((d) => d.id === c.desbloqueo);
      await expect(page.getByTestId(`senda-compania-bloqueada-${c.id}`)).toContainText(
        req?.name ?? "",
      );
    }
    // La lista hace scroll (la página no): la última fila bloqueada se alcanza dentro del marco.
    const ultima = bloqueadas.at(-1)?.id ?? "";
    await page.getByTestId(`senda-compania-ficha-${ultima}`).scrollIntoViewIfNeeded();
    await quieto(page);
    await evidencia(page, "bloqueadas-con-candado");
    // ↑ desde la primera da la vuelta, pero solo entre las disponibles.
    await page.locator("body").focus();
    await page.keyboard.press("ArrowUp");
    const libres = ctx.config.companias.filter((c) => !c.desbloqueo);
    await expect(page.getByTestId("senda-companias")).toHaveAttribute(
      "data-elegida",
      libres.at(-1)?.id ?? "",
    );
  });

  test("TC-1103 [alternativo] doble clic en una compañía empieza con ella; Volver no empieza nada", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[1]);
    await page.goto(`/?modo=senda&semilla=9&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    await page.getByTestId("senda-companias-volver").click();
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    expect(
      await page.evaluate(() => window.localStorage.getItem("perfectday.senda.run.v3")), // DEC-137
    ).toBeNull();
    await page.getByTestId("senda-nueva").click();
    await page.getByTestId("modo-muerte-permanente").uncheck({ force: true });
    await expect(page.getByTestId("senda-modo-frase")).toHaveAttribute("data-modo", "clasico");
    await quieto(page);
    await evidencia(page, "sin-muerte-permanente-960");
    await page.getByTestId("senda-compania-circulo").dblclick();
    await expect(page.getByTestId("senda-mapa")).toBeVisible(CARGA);
    const run = await leerGuardado(page);
    expect(run.companyId).toBe("circulo");
    expect(run.muertePermanente).toBe(false);
  });

  test("TC-1128 A-11 el inicio de La Senda explica cómo se juega y abre todas las reglas", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    await page.setViewportSize(PANTALLAS[0]);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    const como = page.getByTestId("senda-como-se-juega");
    await expect(como).toBeVisible(CARGA);
    for (const id of ["senda", "reloj", "luz", "dia-perfecto", "modos"])
      await expect(page.getByTestId(`senda-como-${id}`)).toBeVisible();
    // Las cifras salen de la configuración (actos y batallas del día perfecto).
    await expect(page.getByTestId("senda-como-senda")).toContainText(
      ctx.config.actos[0]?.name ?? "",
    );
    await expect(page.getByTestId("senda-como-dia-perfecto")).toContainText(
      String(ctx.config.reloj.diaPerfecto.batallas),
    );
    await quieto(page);
    await evidencia(page, "como-se-juega");
    await page.getByTestId("senda-inicio-reglas").click();
    await expect(page.getByTestId("enciclopedia-senda")).toBeVisible();
    await quieto(page);
    await evidencia(page, "todas-las-reglas");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("enciclopedia-senda")).toHaveCount(0);
  });
});
