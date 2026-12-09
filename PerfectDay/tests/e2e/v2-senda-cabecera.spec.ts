// La Senda v2, carril C (R1, C1-03): cabecera con el reloj por franjas y tramos, plazo, vela de la vigilia,
// plazas, sello del modo y reliquias (ESP-011 §5.3; HU-065 y HU-066). Los guardados se inyectan con `enTramo` y
// los números se leen de la configuración y del núcleo.
import {
  deadline,
  deadlineReinforcements,
  type Franja,
  type RunState,
} from "../../packages/senda/src/index";
import { FRANJA_NOMBRE, formatTramos } from "../../apps/client/src/game/senda/format";
import { expect, test } from "./evidence";
import {
  continuar,
  enTramo,
  inyectar,
  nueva,
  plazoVencido,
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

  test("TC-624 plazo, vela de la vigilia, plazas, sello del modo y reliquias llevadas con su detalle", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const c = ctx.config;
    const reliquia = c.reliquias.lista.find((r) => r.clase === "reliquia" && !r.soloModo);
    if (!reliquia) throw new Error("sin reliquias en la configuración");
    const base = nueva();
    // La vela avisa cuando faltan 5 tramos o menos: se dejan 2.
    const despierto = c.reloj.vigilia.tramos - 2;
    const run: RunState = {
      ...base,
      reloj: base.reloj + despierto,
      ultimaAcampada: base.reloj,
      reliquias: [reliquia.id],
    };
    await inyectar(page, run);
    await continuar(page);
    const margen = deadline(ctx, run) - run.reloj;
    const plazo = page.getByTestId("senda-plazo");
    await expect(plazo).toHaveAttribute("data-vencido", "false");
    await expect(plazo).toHaveText(`Plazo: quedan ${formatTramos(margen)}`);
    const vela = page.getByTestId("senda-despierto");
    await expect(vela).toHaveAttribute("data-tramos", String(despierto));
    // Cabecera compacta (DEC-084): el «/» visible va oculto al lector de pantalla, que lee «de».
    await expect(vela).toContainText(
      new RegExp(`Sin acampar: ${despierto} de /?${c.reloj.vigilia.tramos}`),
    );
    await expect(page.getByTestId("senda-vigilia-cerca")).toHaveAttribute("data-faltan", "2");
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

  test("TC-625 [alternativo] plazo vencido con sus refuerzos, sin reliquias y sin almacenamiento", async ({
    page,
    browser,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = plazoVencido();
    await inyectar(page, run);
    await continuar(page);
    const refuerzos = deadlineReinforcements(ctx, run);
    expect(refuerzos).toBeGreaterThan(0);
    const plazo = page.getByTestId("senda-plazo");
    await expect(plazo).toHaveAttribute("data-vencido", "true");
    await expect(plazo).toHaveAttribute("data-refuerzos", String(refuerzos));
    await expect(plazo).toHaveClass(/senda-plazo--vencido/);
    await expect(plazo).toHaveText(
      `Plazo vencido: los rivales traen ${refuerzos} ${refuerzos === 1 ? "refuerzo" : "refuerzos"}`,
    );
    await expect(page.getByTestId("senda-reliquias-vacia")).toHaveText("Sin reliquias");
    await evidencia(page, "plazo-vencido-y-sin-reliquias");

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
});
