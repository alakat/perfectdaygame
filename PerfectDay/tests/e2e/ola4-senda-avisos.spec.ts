// Ola 4: avisos de La Senda a la vista. TC-1123 (A-17, lo que trae la marcha), TC-1124 (A-18, día perfecto en la
// cabecera), TC-1125 (A-19, relevo entre asaltos) y TC-1126 (A-20, puntuación desglosada en el fin).
import type { Page } from "@playwright/test";
import {
  arrivals,
  effectiveConfig,
  previewMarch,
  runScore,
  type RunState,
} from "../../packages/senda/src/index";
import { PANTALLAS, expect, quieto, test } from "./ola4";
import {
  continuar,
  enRelevo,
  inyectar,
  leerGuardado,
  nueva,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";

const CARGA = { timeout: 60_000 };

const config = () => effectiveConfig(sendaCtx(), 0);
const tramosDia = () => config().reloj.franjas.length * config().reloj.tramosPorFranja;

/** Abre el detalle de la primera parada elegible del mapa y devuelve su id. */
async function abrirParada(page: Page, run: RunState): Promise<string> {
  const l = arrivals(sendaCtx(), run)[0];
  if (!l) throw new Error("sin paradas elegibles");
  await page.getByTestId(`senda-nodo-${l.paradaId}`).click();
  await expect(page.getByTestId("senda-mapa-detalle")).toHaveAttribute("data-parada", l.paradaId);
  return l.paradaId;
}

test.describe("Ola 4 · avisos de La Senda", () => {
  test("TC-1123 A-17 antes de marchar se ven el día que se cierra, la vigilia y quién llega con menos", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[0]);
    const c = config();
    const dp = c.reloj.diaPerfecto;
    // 1) Al final del día, con el día perfecto en la mano: la marcha cruza el alba y lo cierra.
    const alba: RunState = {
      ...nueva(),
      reloj: tramosDia() - 1,
      ultimaAcampada: tramosDia() - 1,
      diaEnCurso: { dia: 1, batallas: dp.batallas, bajas: 0 },
    };
    await inyectar(page, alba);
    await continuar(page);
    const id = await abrirParada(page, alba);
    await expect(page.getByTestId(`senda-llegada-cierre-${id}-1`)).toHaveAttribute(
      "data-perfecto",
      "true",
    );
    await expect(page.getByTestId(`senda-llegada-cierre-${id}-1`)).toContainText(
      `+${dp.provisiones} provisiones`,
    );
    // Fuera del desplegable: visible sin abrir nada.
    await expect(page.getByTestId(`senda-llegada-cierre-${id}-1`)).toBeVisible();
    await quieto(page);
    await evidencia(page, "cierre-dia-perfecto");

    // 2) De noche y sin acampar: La Guardia (diurna) llega con atributos de menos y empieza la vigilia.
    const inicioNoche =
      c.reloj.franjas.findIndex((f) => f.id === "noche") * c.reloj.tramosPorFranja;
    const noche: RunState = {
      ...nueva(),
      reloj: inicioNoche,
      ultimaAcampada: inicioNoche - c.reloj.vigilia.tramos + 1,
    };
    const l = arrivals(sendaCtx(), noche)[0];
    if (!l) throw new Error("sin llegada");
    const p = previewMarch(sendaCtx(), noche, l.tramos);
    await reemplazar(page, noche);
    await continuar(page);
    const id2 = await abrirParada(page, noche);
    if (p.entraEnVigilia)
      await expect(page.getByTestId(`senda-llegada-vigilia-${id2}`)).toContainText("vigilia");
    const negativos = Object.values(l.ajustes).some((xs) => xs.some((a) => a.delta < 0));
    if (negativos)
      await expect(page.getByTestId(`senda-llegada-penalizaciones-${id2}`)).toBeVisible();
    expect(p.entraEnVigilia || negativos).toBe(true);
    await quieto(page);
    await evidencia(page, "noche-vigilia-y-penalizaciones");
  });

  test("TC-1124 A-18 el mapa enseña el progreso del día perfecto y lo explica", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[0]);
    const dp = config().reloj.diaPerfecto;
    const run: RunState = { ...nueva(), diaEnCurso: { dia: 1, batallas: 1, bajas: 0 } };
    await inyectar(page, run);
    await continuar(page);
    const chip = page.getByTestId("senda-dia-perfecto");
    await expect(chip).toHaveAttribute("data-batallas", "1");
    await expect(chip).toHaveAttribute("data-objetivo", String(dp.batallas));
    await expect(chip).toHaveAttribute("data-estado", 1 >= dp.batallas ? "conseguido" : "en-curso");
    await expect(chip).toContainText(`1 de ${dp.batallas} batallas`);
    await page.getByTestId("senda-explicacion-ancla-diaPerfecto").hover();
    await expect(page.getByTestId("senda-explicacion")).toHaveAttribute(
      "data-recurso",
      "diaPerfecto",
    );
    await expect(page.getByTestId("senda-explicacion")).toContainText("Día perfecto");
    await evidencia(page, "dia-perfecto-en-curso");
    // Con más bajas de las permitidas, ya no se puede.
    await reemplazar(page, {
      ...nueva(),
      diaEnCurso: { dia: 1, batallas: 1, bajas: dp.maxBajas + 1 },
    });
    await continuar(page);
    await expect(page.getByTestId("senda-dia-perfecto")).toHaveAttribute("data-estado", "perdido");
    await quieto(page);
    await evidencia(page, "dia-perfecto-perdido");
  });

  test("TC-1125 A-19 en el relevo se ve que la parada sigue y qué se arrastra", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(PANTALLAS[0]);
    const run = enRelevo();
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue")).toHaveAttribute(
      "data-relevo",
      "true",
      CARGA,
    );
    const panel = page.getByTestId("senda-relevo");
    await expect(panel).toContainText("la parada sigue");
    await expect(page.getByTestId("senda-relevo-pv")).toBeVisible();
    await expect(page.getByTestId("senda-relevo-caidas")).toBeVisible();
    await expect(page.getByTestId("senda-relevo-premio")).toBeVisible();
    const g = await leerGuardado(page);
    if (g.pendiente?.fase !== "despliegue") throw new Error(g.fase);
    const caida = g.compania.find(
      (u) => g.pendiente?.fase === "despliegue" && g.pendiente.bloqueadas.includes(u.key),
    );
    if (caida) await expect(page.getByTestId("senda-relevo-caidas")).toContainText(caida.nombre);
    await panel.scrollIntoViewIfNeeded();
    await quieto(page);
    await evidencia(page, "relevo");
  });

  for (const tam of PANTALLAS)
    test(`TC-1126 A-20 el fin de la senda enseña la puntuación desglosada sin abrir la crónica (${tam.width}×${tam.height})`, async ({
      page,
      evidencia,
    }) => {
      await page.setViewportSize(tam);
      await inyectar(page, nueva());
      await continuar(page);
      await page.getByTestId("senda-abandonar").click();
      await page.getByTestId("senda-abandonar-confirmar").click();
      await expect(page.getByTestId("senda-fin")).toBeVisible();
      const fin = await leerGuardado(page);
      const s = runScore(sendaCtx(), fin);
      const desglose = page.getByTestId("senda-fin-desglose");
      await expect(desglose).toBeVisible();
      for (const l of s.lineas.filter((x) => x.cantidad !== 0 || x.puntos !== 0))
        await expect(page.getByTestId(`senda-fin-desglose-${l.concepto}`)).toHaveAttribute(
          "data-puntos",
          String(l.puntos + 0),
        );
      await expect(page.getByTestId("senda-fin-cronica")).toBeHidden();
      await desglose.scrollIntoViewIfNeeded();
      await quieto(page);
      await evidencia(page, `fin-desglose-${tam.width}`);
    });

  test("TC-1127 A-22 las reglas de La Senda se abren desde el mapa y citan la configuración", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize(PANTALLAS[1]);
    await inyectar(page, nueva());
    await continuar(page);
    await page.getByTestId("senda-abrir-reglas").click();
    const popup = page.getByTestId("enciclopedia-senda");
    await expect(popup).toBeVisible();
    await page.getByTestId("enciclopedia-senda-buscar").fill("vigilia");
    await expect(page.getByTestId("reglas-senda-vigilia")).toContainText(
      String(config().reloj.vigilia.tramos),
    );
    await quieto(page);
    await evidencia(page, "reglas-desde-el-mapa-960");
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
  });
});
