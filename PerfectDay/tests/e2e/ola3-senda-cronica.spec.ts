// Ola 3, carril C (R3): crónica entre sendas, compañías desbloqueables, ascensiones, senda del día, compartir y
// sugerencia del tutorial (DEC-054; HU-041, HU-046). Lo esperado se lee del núcleo (runScore, runUnlocks,
// shareText, createRun) y de la configuración; ningún número de senda.json está escrito aquí.
import type { Page } from "@playwright/test";
import { createRun, runScore, runUnlocks, shareText } from "../../packages/senda/src/index";
import { LESSONS } from "../../apps/client/src/game/tutorial";
import { expect, test } from "./evidence";
import {
  aplicar,
  CLAVE_SENDA,
  conJefeDelPrimerActo,
  continuar,
  cronicaCon,
  desbloqueoDeAscension,
  desbloqueoDeCompania,
  inyectar,
  inyectarCronica,
  leerCronica,
  leerGuardado,
  nueva,
  RAPIDO,
  sendaCtx,
  sinDesplazamientoHorizontal,
} from "./senda-fixtures";
import { conEnlace, empezarCon } from "./nueva-senda";

/** Abandona la senda en curso desde la cabecera y confirma. */
async function abandonar(page: Page): Promise<void> {
  await page.getByTestId("senda-abandonar").click();
  await page.getByTestId("senda-abandonar-confirmar").click();
  await expect(page.getByTestId("senda-fin")).toHaveAttribute("data-resultado", "abandono");
}

/** Bloquea localStorage (acceso denegado) antes de cargar la página. */
async function sinAlmacenamiento(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("almacenamiento denegado", "SecurityError");
      },
    });
  });
}

const libre = () => sendaCtx().config.companias.find((c) => !c.desbloqueo);
const bloqueada = () =>
  sendaCtx().config.companias.find((c) => c.id === "errantes") ??
  sendaCtx().config.companias.find((c) => c.desbloqueo);

test.describe("La Senda R3: crónica y desbloqueos", () => {
  test("TC-558 terminar una senda la añade a la crónica con su puntuación y sus desbloqueos", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = conJefeDelPrimerActo(nueva());
    const fin = aplicar(run, { type: "abandonar" });
    const ganados = runUnlocks(ctx, fin);
    expect(ganados.length).toBeGreaterThan(0);
    // Sin crónica previa: los desbloqueos de esta senda son nuevos (v2: inyectar pone la completa por defecto).
    await inyectar(page, run, { cronica: null });
    await continuar(page);
    await abandonar(page);
    for (const id of ganados)
      await expect(page.getByTestId(`senda-fin-desbloqueo-${id}`)).toHaveAttribute(
        "data-nuevo",
        "true",
      );
    await evidencia(page, "fin-con-desbloqueos");
    const cronica = await leerCronica(page);
    expect(cronica?.sendas).toBe(1);
    expect(cronica?.desbloqueos).toEqual(ganados);

    await page.getByTestId("senda-otra").click();
    const vista = page.getByTestId("senda-cronica");
    await expect(vista).toHaveAttribute("data-sendas", "1");
    await expect(page.getByTestId("senda-cronica-mejor-0")).toHaveAttribute(
      "data-puntos",
      String(runScore(ctx, fin).total),
    );
    for (const id of ganados)
      await expect(page.getByTestId(`senda-desbloqueo-${id}`)).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await evidencia(page, "cronica-en-el-inicio");
  });

  test("TC-559 [alternativo] una crónica dañada o sin almacenamiento no rompe la pantalla", async ({
    page,
    browser,
    evidencia,
  }) => {
    await inyectarCronica(page, "{esto no es una crónica");
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await expect(page.getByTestId("senda-cronica")).toHaveAttribute("data-estado", "danada");
    await expect(page.getByTestId("senda-cronica-danada")).toBeVisible();
    await evidencia(page, "cronica-danada");
    // Se puede jugar y terminar otra senda: la crónica se escribe de nuevo, ya legible.
    await page.getByTestId("senda-nueva").click();
    await empezarCon(page, libre()?.id ?? "");
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await abandonar(page);
    expect((await leerCronica(page))?.sendas).toBe(1);
    await page.getByTestId("senda-otra").click();
    await expect(page.getByTestId("senda-cronica")).toHaveAttribute("data-estado", "ok");
    await evidencia(page, "cronica-reescrita");

    // Sin almacenamiento: la crónica avisa y la senda se juega igual hasta el fin.
    const ctx2 = await browser.newContext();
    const p2 = await ctx2.newPage();
    await sinAlmacenamiento(p2);
    await p2.goto(`/?modo=senda&${RAPIDO}`);
    await expect(p2.getByTestId("senda-cronica")).toHaveAttribute(
      "data-estado",
      "sinAlmacenamiento",
    );
    await expect(p2.getByTestId("senda-cronica-sin-almacenamiento")).toBeVisible();
    await evidencia(p2, "sin-almacenamiento");
    await p2.getByTestId("senda-nueva").click();
    await empezarCon(p2, libre()?.id ?? "");
    await abandonar(p2);
    await expect(p2.getByTestId("senda-fin-cronica-sin-guardar")).toBeVisible();
    await evidencia(p2, "fin-sin-almacenamiento");
    await ctx2.close();
  });

  test("TC-560 con el desbloqueo en la crónica, la compañía bloqueada se puede elegir", async ({
    page,
    evidencia,
  }) => {
    const c = bloqueada();
    if (!c) throw new Error("sin compañías bloqueadas");
    await inyectarCronica(page, cronicaCon([desbloqueoDeCompania(c.id)]));
    await page.goto(`/?modo=senda&semilla=77&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId(`senda-compania-ficha-${c.id}`)).toHaveAttribute(
      "data-bloqueada",
      "false",
    );
    await expect(page.getByTestId(`senda-compania-${c.id}`)).toBeEnabled();
    await evidencia(page, "compania-desbloqueada");
    await empezarCon(page, c.id);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    const g = await leerGuardado(page);
    expect(g.companyId).toBe(c.id);
    expect(g.seed).toBe(77);
    await evidencia(page, "senda-con-la-compania");
  });

  test("TC-561 [alternativo] sin el desbloqueo, la compañía bloqueada no se puede elegir y dice cómo conseguirla", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const c = bloqueada();
    if (!c) throw new Error("sin compañías bloqueadas");
    const req = ctx.config.desbloqueos.find((d) => d.id === c.desbloqueo);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId(`senda-compania-ficha-${c.id}`)).toHaveAttribute(
      "data-bloqueada",
      "true",
    );
    await expect(page.getByTestId(`senda-compania-${c.id}`)).toBeDisabled();
    await expect(page.getByTestId(`senda-compania-bloqueada-${c.id}`)).toContainText(
      req?.description ?? "",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await evidencia(page, "compania-bloqueada");
  });

  test("TC-562 empezar con ascensión 1 la muestra en la cabecera y en el guardado", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const desb = [desbloqueoDeAscension(1)];
    const companyId = libre()?.id ?? "";
    const r0 = createRun(ctx, { seed: 88, companyId, muertePermanente: true });
    const r1 = createRun(ctx, {
      seed: 88,
      companyId,
      ascension: 1,
      desbloqueos: desb,
      muertePermanente: true,
    });
    if (!r0.ok || !r1.ok) throw new Error("createRun");
    // DEC-137: la ascensión 1 ya no adelanta el plazo (no hay plazo); sube el escalado por día del rival.
    expect(r1.run.ascension).toBe(1);
    expect(r0.run.ascension).toBe(0);
    await inyectarCronica(page, cronicaCon(desb));
    await page.goto(`/?modo=senda&semilla=88&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    // Ola 4 (P-13): la ascensión se elige con ◀ ▶ en la barra de «Elige tu compañía».
    await expect(page.getByTestId("senda-ascension-siguiente")).toBeEnabled();
    await page.getByTestId("senda-ascension-siguiente").click();
    await expect(page.getByTestId("senda-ascension")).toHaveAttribute("data-nivel", "1");
    await expect(page.getByTestId("senda-companias")).toHaveAttribute("data-ascension", "1");
    await evidencia(page, "ascension-elegida");
    await empezarCon(page, companyId);
    await expect(page.getByTestId("senda-ascension-actual")).toHaveAttribute("data-nivel", "1");
    await expect(page.getByTestId("senda-ascension-actual")).toContainText(
      ctx.config.ascensiones.find((a) => a.nivel === 1)?.name ?? "Ascensión 1",
    );
    await expect(page.getByTestId("senda-plazo")).toHaveCount(0);
    expect((await leerGuardado(page)).ascension).toBe(1);
    await evidencia(page, "cabecera-con-ascension");
  });

  test("TC-563 [alternativo] una ascensión no desbloqueada no se puede elegir", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const req = ctx.config.desbloqueos.find((d) => d.id === desbloqueoDeAscension(1));
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    // Ola 4 (P-13): ▶ no pasa a una ascensión cerrada; lo que pide se ve en la línea de información.
    await expect(page.getByTestId("senda-ascension-siguiente")).toBeDisabled();
    await expect(page.getByTestId("senda-ascension-bloqueada-1")).toContainText(
      req?.description ?? "",
    );
    await expect(page.getByTestId("senda-ascension")).toHaveAttribute("data-nivel", "0");
    await evidencia(page, "ascension-bloqueada");
    await empezarCon(page, libre()?.id ?? "");
    await expect(page.getByTestId("senda-ascension-actual")).toHaveCount(0);
    expect((await leerGuardado(page)).ascension).toBe(0);
    await evidencia(page, "senda-sin-ascension");
  });
});

test.describe("La Senda R3: senda del día, compartir y tutorial", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("TC-564 dos entradas el mismo día dan la misma senda y se guarda la mejor puntuación del día", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const dia = "2026-11-19";
    const companyId = libre()?.id ?? "";
    const esperada = createRun(ctx, { seed: 0, companyId, dia });
    if (!esperada.ok) throw new Error(esperada.code);
    const entrar = async () => {
      await page.goto(`/?modo=senda&dia=${dia}&${RAPIDO}`);
      await expect(page.getByTestId("senda-dia")).toHaveAttribute("data-dia", dia);
      await page.getByTestId("senda-del-dia").click();
      if (await page.getByTestId("senda-confirmar-si").isVisible())
        await page.getByTestId("senda-confirmar-si").click();
      await expect(page.getByTestId("senda-companias")).toHaveAttribute(
        "data-semilla",
        String(esperada.run.seed),
      );
      await empezarCon(page, companyId);
      await expect(page.getByTestId("senda-dia-actual")).toHaveAttribute("data-dia", dia);
      return leerGuardado(page);
    };
    const primera = await entrar();
    await evidencia(page, "primera-entrada");
    await abandonar(page);
    const puntos = runScore(ctx, aplicar(primera, { type: "abandonar" })).total;
    const segunda = await entrar();
    expect(segunda.seed).toBe(primera.seed);
    expect(segunda.dia).toBe(dia);
    expect(JSON.stringify(segunda.paradas)).toBe(JSON.stringify(primera.paradas));
    expect(JSON.stringify(segunda.compania)).toBe(JSON.stringify(primera.compania));
    await evidencia(page, "segunda-entrada-misma-senda");
    // La mejor puntuación del día queda en la crónica y se ve en el inicio.
    await page.goto(`/?modo=senda&dia=${dia}&${RAPIDO}`);
    await expect(page.getByTestId("senda-dia")).toHaveAttribute("data-mejor", String(puntos));
    await expect(page.getByTestId("senda-dia-mejor")).toContainText(String(puntos));
    await evidencia(page, "mejor-puntuacion-del-dia");
  });

  test("TC-565 [alternativo] un día no válido juega la senda de hoy y avisa", async ({
    page,
    evidencia,
  }) => {
    const hoy = new Date().toISOString().slice(0, 10);
    await page.goto(`/?modo=senda&dia=2026-02-30&${RAPIDO}`);
    await expect(page.getByTestId("senda-dia-invalido")).toBeVisible();
    await expect(page.getByTestId("senda-dia")).toHaveAttribute("data-dia", hoy);
    await evidencia(page, "dia-invalido");
    await page.getByTestId("senda-del-dia").click();
    await expect(page.getByTestId("senda-companias")).toHaveAttribute("data-dia", hoy);
    await empezarCon(page, libre()?.id ?? "");
    expect((await leerGuardado(page)).dia).toBe(hoy);
    await evidencia(page, "senda-de-hoy");
  });

  test("TC-566 el texto copiado es el de shareText", async ({ page, evidencia }) => {
    const ctx = sendaCtx();
    const run = nueva();
    const esperado = shareText(ctx, aplicar(run, { type: "abandonar" }));
    expect(esperado.split("\n")).toHaveLength(3);
    await inyectar(page, run);
    await continuar(page);
    await abandonar(page);
    // Ola 4 (P-12): debajo del texto va el enlace a la web de la crónica.
    await expect(page.getByTestId("senda-compartir-texto")).toHaveValue(conEnlace(esperado));
    await evidencia(page, "texto-para-compartir");
    await page.getByTestId("senda-compartir-copiar").click();
    await expect(page.getByTestId("senda-compartir-copiado")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(conEnlace(esperado));
    await evidencia(page, "texto-copiado");
  });

  test("TC-567 [alternativo] sin portapapeles, el texto se muestra para copiarlo a mano", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = nueva();
    const esperado = shareText(ctx, aplicar(run, { type: "abandonar" }));
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "clipboard", {
        configurable: true,
        get: () => undefined,
      });
    });
    await inyectar(page, run);
    await continuar(page);
    await abandonar(page);
    await page.getByTestId("senda-compartir-copiar").click();
    await expect(page.getByTestId("senda-compartir-error")).toBeVisible();
    await expect(page.getByTestId("senda-compartir-texto")).toHaveValue(conEnlace(esperado));
    await evidencia(page, "copia-a-mano");
  });

  test("TC-568 la sugerencia del tutorial aparece sin progreso y no aparece con el tutorial completo", async ({
    page,
    evidencia,
  }) => {
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await expect(page.getByTestId("senda-tutorial")).toBeVisible();
    await expect(page.getByTestId("senda-tutorial-ir")).toHaveAttribute("href", /modo=tutorial/);
    await evidencia(page, "sugerencia-sin-progreso");
    await page.evaluate(
      (completadas) =>
        window.localStorage.setItem(
          "perfectday.tutorial.v1",
          JSON.stringify({ version: 1, completadas }),
        ),
      LESSONS.map((l) => l.n),
    );
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    await expect(page.getByTestId("senda-tutorial")).toHaveCount(0);
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBeNull();
    await evidencia(page, "sin-sugerencia-con-el-tutorial-completo");
  });
});
