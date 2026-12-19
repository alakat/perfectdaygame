// La Senda v2, carril C (R1, C1-03): cabecera con el reloj por franjas y tramos, plazas, sello del modo y
// reliquias (ESP-011 §5.3; HU-065 y HU-066). Los guardados se inyectan con `enTramo` y los números se leen de la
// configuración y del núcleo. DEC-137: la cabecera ya no enseña plazo ni vela de la vigilia (TC-1423).
import { arrivals, clockParts, type Franja, type RunState } from "../../packages/senda/src/index";
import { FRANJA_NOMBRE } from "../../apps/client/src/game/senda/format";
import { expect, test } from "./evidence";
import {
  continuar,
  enTramo,
  inyectar,
  nueva,
  RAPIDO,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";
import { empezarCon } from "./nueva-senda";

const FRANJAS: readonly Franja[] = ["alba", "dia", "ocaso", "noche"];

test.describe("La Senda v2: cabecera", () => {
  test("TC-623 el reloj enseña las cuatro franjas y los tramos de la franja actual en cada franja", async ({
    page,
    evidencia,
  }) => {
    const T = sendaCtx().config.reloj.tramosPorFranja;
    const tramo = Math.min(3, T);
    let primero = true;
    for (const [i, f] of FRANJAS.entries()) {
      const run = enTramo(f, tramo, 2);
      if (primero) {
        await inyectar(page, run);
        await continuar(page);
        primero = false;
      } else {
        await reemplazar(page, run);
        await continuar(page);
      }
      const reloj = page.getByTestId("reloj-tramos");
      await expect(reloj).toHaveAttribute("data-franja", f);
      await expect(reloj).toHaveAttribute("data-tramo", String(tramo));
      await expect(reloj).toHaveAttribute(
        "aria-label",
        `Día 2 · ${f === "dia" ? "día" : f} · tramo ${tramo} de ${T}`,
      );
      for (const [j, g] of FRANJAS.entries()) {
        const estado = j < i ? "pasada" : j === i ? "actual" : "futura";
        const el = page.getByTestId(`reloj-franja-${g}`);
        await expect(el).toHaveAttribute("data-estado", estado);
        await expect(el).toHaveClass(new RegExp(`senda-reloj-franja--${estado}`));
      }
      // Solo los tramos de la franja actual, nunca los del día entero.
      await expect(reloj.locator('[data-testid^="reloj-tramo-"]')).toHaveCount(T);
      for (let k = 1; k <= T; k++) {
        const estado = k < tramo ? "gastado" : k === tramo ? "actual" : "queda";
        const el = page.getByTestId(`reloj-tramo-${k}`);
        await expect(el).toHaveAttribute("data-estado", estado);
        await expect(el).toHaveAttribute("aria-label", new RegExp(`Tramo ${k}: ${estado}`));
      }
      await expect(page.getByTestId("senda-reloj")).toHaveText(
        `Día 2 · ${FRANJA_NOMBRE[f]} · tramo ${tramo}`,
      );
      await evidencia(page, `reloj-${f}`);
    }
  });

  test("TC-624 plazas, sello del modo y reliquias llevadas con su detalle", async ({
    page,
    evidencia,
  }) => {
    const c = sendaCtx().config;
    const reliquia = c.reliquias.lista.find((r) => r.clase === "reliquia" && !r.soloModo);
    if (!reliquia) throw new Error("sin reliquias en la configuración");
    const base = nueva();
    const run: RunState = { ...base, reliquias: [reliquia.id] };
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-plazas")).toHaveText(
      `Plazas: ${run.plazas}/${c.compania.plazasMax}`,
    );
    await expect(page.getByTestId("senda-cabecera").getByTestId("sello-modo")).toHaveText(
      "Muerte permanente",
    );
    const r = page.getByTestId(`senda-reliquia-${reliquia.id}`);
    await expect(r).toContainText(reliquia.name);
    await expect(r).toContainText(reliquia.description);
    await expect(page.getByTestId("senda-reliquias-vacia")).toHaveCount(0);
    await evidencia(page, "cabecera-completa");

    await page.getByTestId("leyenda-abrir").click();
    await expect(page.getByTestId("leyenda")).toBeVisible();
    await evidencia(page, "leyenda-desde-la-cabecera");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("leyenda")).toHaveCount(0);
    await evidencia(page, "leyenda-cerrada");
  });

  test("TC-625 [alternativo] sin reliquias y sin almacenamiento", async ({
    page,
    browser,
    evidencia,
  }) => {
    await inyectar(page, nueva());
    await continuar(page);
    await expect(page.getByTestId("senda-reliquias-vacia")).toHaveText("Sin reliquias");
    await evidencia(page, "sin-reliquias");

    // Sin almacenamiento utilizable: la senda se juega y la cabecera avisa de que no se guarda.
    const origen = new URL(page.url()).origin;
    const contexto = await browser.newContext();
    const otra = await contexto.newPage();
    await otra.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("cuota", "QuotaExceededError");
      };
    });
    await otra.goto(`${origen}/?modo=senda&semilla=1&${RAPIDO}`);
    await otra.getByTestId("senda-nueva").click();
    await empezarCon(otra, "guardia");
    await expect(otra.getByTestId("senda-cabecera")).toBeVisible();
    await expect(otra.getByTestId("senda-sin-guardado")).toBeVisible();
    await expect(otra.getByTestId("reloj-tramos")).toHaveAttribute("data-tramo", "1");
    await evidencia(otra, "sin-almacenamiento");
    await contexto.close();
    await evidencia(page, "fin");
  });

  test("TC-1423 la cabecera de la senda no enseña plazo ni vela", async ({ page, evidencia }) => {
    // DEC-137: en una senda nueva no hay plazo, vela de la vigilia ni aviso de vigilia; el dial de franja sí.
    await page.goto(`/?modo=senda&semilla=1&${RAPIDO}`);
    await page.getByTestId("senda-nueva").click();
    await empezarCon(page, "guardia");
    const cabecera = page.getByTestId("senda-cabecera");
    await expect(cabecera).toBeVisible();
    await expect(page.getByTestId("reloj-tramos")).toBeVisible();
    await expect(page.getByTestId("reloj-tramos")).toHaveAttribute("data-franja", "alba");
    await expect(page.getByTestId("senda-reloj")).toHaveAttribute("data-dia", "1");
    await expect(page.getByTestId("senda-plazo")).toHaveCount(0);
    await expect(page.getByTestId("senda-despierto")).toHaveCount(0);
    await expect(page.getByTestId("senda-vigilia")).toHaveCount(0);
    await expect(page.getByTestId("senda-vigilia-cerca")).toHaveCount(0);
    await expect(cabecera).not.toContainText(/plazo|vigilia|sin acampar/i);
    await evidencia(page, "cabecera-sin-plazo-ni-vela");
  });

  test("TC-1423 [alternativo] en una pantalla estrecha (375 px), «Acabarías en …» no tapa nada que se pueda pulsar", async ({
    page,
    evidencia,
  }) => {
    // Revisión final de PLAN-015a: el texto superpuesto bajo el reloj (DEC-137) en un móvil estrecho, una tableta y
    // un escritorio.
    const ctx = sendaCtx();
    // Último tramo del día: cualquier marcha acaba en otra franja y la cabecera escribe «Acabarías en …».
    const run = enTramo("dia", ctx.config.reloj.tramosPorFranja);
    const l = arrivals(ctx, run).find(
      (x) => clockParts(ctx.config, x.reloj).franja !== clockParts(ctx.config, run.reloj).franja,
    );
    if (!l) throw new Error("sin llegada en otra franja");
    await inyectar(page, run);
    await continuar(page);
    for (const ancho of [375, 768, 1280]) {
      await page.setViewportSize({ width: ancho, height: 740 });
      await page.mouse.move(0, 0);
      const cabecera = page.getByTestId("senda-cabecera");
      const alto = (await cabecera.boundingBox())?.height ?? 0;
      await page.getByTestId(`senda-nodo-${l.paradaId}`).hover();
      const acabarias = page.getByTestId("reloj-acabarias");
      await expect(acabarias).toBeVisible();
      await evidencia(page, `ancho-${ancho}-hover-ruta`);
      // Ningún elemento pulsable visible se cruza con el texto superpuesto.
      const choques = await acabarias.evaluate((el) => {
        const a = el.getBoundingClientRect();
        const pulsables = document.querySelectorAll<HTMLElement>(
          'button, a[href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])',
        );
        const out: string[] = [];
        for (const p of pulsables) {
          if (p === el || p.contains(el) || el.contains(p)) continue;
          const b = p.getBoundingClientRect();
          if (b.width === 0 || b.height === 0) continue;
          const cruza =
            a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          if (cruza) out.push(p.dataset.testid ?? p.tagName.toLowerCase());
        }
        return out;
      });
      expect(choques, `ancho ${ancho}`).toEqual([]);
      // No se sale de la pantalla y previsualizar no cambia el alto de la cabecera (DEC-137).
      const caja = await acabarias.boundingBox();
      expect((caja?.x ?? 0) + (caja?.width ?? 0)).toBeLessThanOrEqual(ancho);
      expect((await cabecera.boundingBox())?.height, `ancho ${ancho}`).toBe(alto);
    }
  });
});
