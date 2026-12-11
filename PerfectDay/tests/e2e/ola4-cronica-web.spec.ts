// Ola 4, P-12 (DEC-111 propuesta): «Compartir» del fin de senda da un enlace a la web de la crónica (/cronica#v1.…),
// sin servidor: la senda parada a parada con el estilo del juego y «Juega tu senda». TC-1109 (de la senda a la web),
// TC-1110 (crónica larga: secciones a 1280×720 y 960×640) y TC-1111 (enlaces dañados: aviso amable).
import {
  POLITICAS,
  runSenda,
  sendaChronicle,
  type CronicaSenda,
} from "../../packages/senda/src/index";
import { codificarCronica } from "../../apps/client/src/game/senda/cronicaWeb";
import { PANTALLAS, expect, quieto, test } from "./ola4";
import { continuar, inyectar, nueva, sendaCtx } from "./senda-fixtures";

const CARGA = { timeout: 60_000 };

/** La senda terminada con más paradas de unas cuantas semillas (determinista). */
function cronicaLarga(): CronicaSenda {
  const ctx = sendaCtx();
  const codicioso = POLITICAS.codicioso;
  if (!codicioso) throw new Error("sin política");
  let mejor: CronicaSenda | null = null;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = runSenda(ctx, { seed, companyId: "guardia", politica: codicioso });
    if (!s.run || s.run.resultado === "en_curso") continue;
    const c = sendaChronicle(ctx, s.run);
    if (!mejor || c.paradas.length > mejor.paradas.length) mejor = c;
  }
  if (!mejor) throw new Error("sin sendas terminadas");
  return mejor;
}

test.describe("Ola 4 · P-12 Crónica como web", () => {
  test("TC-1109 del fin de senda a la web: Compartir lleva el enlace y «Ver la crónica» la abre", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[0]);
    await inyectar(page, nueva());
    await continuar(page);
    await page.getByTestId("senda-abandonar").click();
    await page.getByTestId("senda-abandonar-confirmar").click();
    await expect(page.getByTestId("senda-fin")).toHaveAttribute("data-resultado", "abandono");
    const compartir = page.getByTestId("senda-compartir");
    await expect(compartir).toHaveAttribute("data-enlace", /\/cronica#v1\.[A-Za-z0-9_-]+$/);
    const enlace = (await compartir.getAttribute("data-enlace")) ?? "";
    expect(enlace.length).toBeLessThan(4096);
    await expect(page.getByTestId("senda-compartir-ver")).toHaveAttribute("href", enlace);
    await quieto(page);
    await evidencia(page, "fin-con-ver-cronica");
    await page.goto(enlace);
    await expect(page.getByTestId("cronica-web")).toHaveAttribute("data-estado", "ok", CARGA);
    await expect(page.getByTestId("cronica-titulo")).toContainText("La Guardia abandonó La Senda");
    await expect(page.getByTestId("cronica-jugar")).toHaveAttribute("href", "/?modo=senda");
    await expect(page.getByTestId("cronica-jugar-misma")).toHaveAttribute(
      "href",
      /\/\?modo=senda&semilla=\d+$/,
    );
    await quieto(page);
    await evidencia(page, "web-cronica-abandono");
  });

  for (const tam of PANTALLAS)
    test(`TC-1110 crónica larga a ${tam.width}×${tam.height}: compañía, puntos desglosados y paradas con sus decisiones`, async ({
      page,
      evidencia,
    }) => {
      const c = cronicaLarga();
      const f = await codificarCronica(c);
      await page.setViewportSize(tam);
      await page.goto(`/cronica#${f}`);
      await expect(page.getByTestId("cronica-web")).toHaveAttribute("data-estado", "ok", CARGA);
      await expect(page.getByTestId("cronica-paradas").locator("> li")).toHaveCount(
        c.paradas.length,
      );
      for (const u of c.unidades)
        await expect(page.getByTestId(`cronica-unidad-${u.key}`)).toHaveAttribute(
          "data-viva",
          u.viva ? "true" : "false",
        );
      await expect(page.getByTestId("cronica-total")).toHaveText(c.puntos.toLocaleString("es-ES"));
      // Cada batalla dice contra quién; las decisiones se ven con su nombre.
      const batallas = c.paradas.flatMap((p) => p.hechos).filter((h) => h.k === "batalla");
      await expect(page.locator('[data-hecho="batalla"]')).toHaveCount(batallas.length);
      for (const b of batallas.slice(0, 3))
        if (b.k === "batalla")
          await expect(page.getByTestId("cronica-paradas")).toContainText(b.rival);
      const sinScroll = await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      );
      expect(sinScroll).toBe(true);
      await quieto(page);
      await evidencia(page, `cabecera-${tam.width}`);
      await page.getByTestId("cronica-paradas").scrollIntoViewIfNeeded();
      await page.mouse.wheel(0, 200);
      await quieto(page);
      await evidencia(page, `paradas-${tam.width}`);
      await page.getByTestId("cronica-jugar").scrollIntoViewIfNeeded();
      await quieto(page);
      await evidencia(page, `final-${tam.width}`);
    });

  test("TC-1111 [error] un enlace cortado, vacío o de otra versión enseña un aviso amable y «Juega tu senda»", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[0]);
    const f = await codificarCronica(cronicaLarga());
    const casos = [
      { hash: f.slice(0, Math.floor(f.length / 2)), error: "formato", paso: "cortado" },
      { hash: "", error: "vacia", paso: "vacio" },
      { hash: "v7.AAAA", error: "version", paso: "otra-version" },
    ] as const;
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    for (const c of casos) {
      await page.goto(`/cronica${c.hash ? `#${c.hash}` : ""}`);
      await expect(page.getByTestId("cronica-error")).toHaveAttribute("data-error", c.error, CARGA);
      await expect(page.getByTestId("cronica-jugar")).toBeVisible();
      await quieto(page);
      await evidencia(page, `error-${c.paso}`);
    }
    expect(errores).toEqual([]);
  });
});
