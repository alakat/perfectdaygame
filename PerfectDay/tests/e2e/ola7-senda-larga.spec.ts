// Ola 7 (MACRO-01, DEC-123 y DEC-123): el mapa de un acto de 12 etapas se lee y se juega a 1280×720 y a 960×640
// (se desplaza dentro de su escenario, nunca la página), el fin del acto lleva al jefe, y una senda guardada con los
// actos cortos de antes avisa sin cargarse ni borrarse. Capturas «o7-» para la revisión de Miki.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import {
  createRun,
  serializeRun,
  type Parada,
  type RunState,
} from "../../packages/senda/src/index";
import { expect, FECHA, test } from "./evidence";
import {
  CLAVE_SENDA,
  RAPIDO,
  elegirParada,
  inyectar,
  nueva,
  sendaCtx,
  sinDesplazamientoHorizontal,
  todosLosDesbloqueos,
} from "./senda-fixtures";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
/** Carpeta de revisión de arte del proyecto principal (fuera del worktree): las capturas «o7-» se copian allí. */
const ARTE = resolve(ROOT, "../../../../PerfectDay/okf/arte/exp-arte");
const TAMANOS = [
  { w: 1280, h: 720 },
  { w: 960, h: 640 },
] as const;

/**
 * Captura con nombre fijo «o7-…» en las evidencias del día y su copia en okf/arte/exp-arte. Va antes de `evidencia`:
 * la captura de página completa cambia el tamaño de la ventana y el mapa vuelve al principio de su desplazamiento.
 */
async function captura(page: Page, tc: string, nombre: string): Promise<void> {
  const dir = join(ROOT, "tests/evidence", FECHA, tc);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${nombre}.png`);
  await page.screenshot({ path: file });
  try {
    mkdirSync(ARTE, { recursive: true });
    copyFileSync(file, join(ARTE, `${nombre}.png`));
  } catch {
    // Sin la carpeta del proyecto principal (CI), basta la evidencia.
  }
}

/** Senda situada en la parada de la etapa `etapa` del acto 1, siguiendo siempre el primer camino. */
function enEtapa(etapa: number, base: RunState = nueva()): RunState {
  const visitadas: string[] = [];
  let p: Parada | undefined = Object.values(base.paradas).find(
    (x) => x.acto === 1 && x.etapa === 1,
  );
  while (p && p.etapa <= etapa) {
    visitadas.push(p.id);
    const sig = p.siguientes[0];
    p = sig ? base.paradas[sig.a] : undefined;
  }
  return { ...base, visitadas, reloj: 30, ultimaAcampada: 20 };
}

/** Caja del elemento dentro de la ventana visible del desplazamiento del mapa. */
async function aLaVista(page: Page, testid: string): Promise<boolean> {
  return page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`);
    const caja = document.querySelector('[data-testid="senda-mapa-desplaza"]');
    if (!el || !caja) return false;
    const a = el.getBoundingClientRect();
    const b = caja.getBoundingClientRect();
    return a.left >= b.left - 1 && a.right <= b.right + 1 && a.width > 0;
  }, testid);
}

test.describe("Ola 7: senda larga", () => {
  for (const t of TAMANOS) {
    test(`TC-1350 mapa de 12 etapas a ${t.w}×${t.h}: legible, desplazable y sin desplazar la página`, async ({
      page,
      evidencia,
    }) => {
      await page.setViewportSize({ width: t.w, height: t.h });
      const run = nueva();
      await inyectar(page, run);
      await page.goto(`/?modo=senda&${RAPIDO}`);
      await page.getByTestId("senda-continuar").click();
      const caja = page.getByTestId("senda-mapa-desplaza");
      await expect(caja).toHaveAttribute("data-largo", "true");
      const acto1 = Object.values(run.paradas).filter((p) => p.acto === 1);
      expect(Math.max(...acto1.map((p) => p.etapa))).toBe(13);
      await expect(page.locator('[data-testid^="senda-nodo-a1e"]')).toHaveCount(acto1.length);
      expect(await sinDesplazamientoHorizontal(page)).toBe(true);
      // Las paradas elegibles de la etapa 1 se ven al abrir y sus iconos no se encogen por debajo de 28 px.
      const elegibles = acto1.filter((p) => p.etapa === 1);
      for (const p of elegibles) expect(await aLaVista(page, `senda-nodo-${p.id}`)).toBe(true);
      const icono = await page
        .getByTestId(`senda-nodo-${elegibles[0]?.id ?? ""}`)
        .locator(".senda-nodo-icono")
        .boundingBox();
      expect(icono?.width ?? 0).toBeGreaterThanOrEqual(28);
      const { scroll, cliente } = await caja.evaluate((el) => ({
        scroll: el.scrollWidth,
        cliente: el.clientWidth,
      }));
      expect(scroll).toBeGreaterThan(cliente);
      await captura(page, "TC-1350", `o7-mapa-12-etapas-${t.w}x${t.h}`);
      await evidencia(page, `mapa-inicio-${t.w}`);
      // Al final del desplazamiento se ve el jefe.
      await caja.evaluate((el) => (el.scrollLeft = el.scrollWidth));
      const jefe = acto1.find((p) => p.tipo === "jefe");
      await expect.poll(() => aLaVista(page, `senda-nodo-${jefe?.id ?? ""}`)).toBe(true);
      expect(await sinDesplazamientoHorizontal(page)).toBe(true);
      await captura(page, "TC-1350", `o7-mapa-12-etapas-${t.w}x${t.h}-final`);
    });
  }

  test("TC-1351 en mitad del acto el mapa abre en la parada actual y la ventana de una elegible cabe a la vista", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    const run = enEtapa(7);
    const actual = run.visitadas.at(-1) ?? "";
    await inyectar(page, run);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId(`senda-nodo-${actual}`)).toHaveAttribute("data-estado", "actual");
    await expect.poll(() => aLaVista(page, `senda-nodo-${actual}`)).toBe(true);
    const sig = run.paradas[actual]?.siguientes[0]?.a ?? "";
    await elegirParada(page, sig);
    await expect.poll(() => aLaVista(page, "senda-mapa-detalle")).toBe(true);
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await captura(page, "TC-1351", "o7-mapa-mitad-del-acto-960x640");
    await evidencia(page, "mitad-del-acto-con-detalle");
  });

  test("TC-1352 fin del acto: desde la última etapa el jefe es elegible y su ventana se ve", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const run = enEtapa(12);
    const actual = run.paradas[run.visitadas.at(-1) ?? ""];
    const jefe = actual?.siguientes[0]?.a ?? "";
    expect(run.paradas[jefe]?.tipo).toBe("jefe");
    await inyectar(page, run);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId(`senda-nodo-${jefe}`)).toHaveAttribute("data-estado", "elegible");
    await expect.poll(() => aLaVista(page, `senda-nodo-${jefe}`)).toBe(true);
    await elegirParada(page, jefe);
    await expect.poll(() => aLaVista(page, "senda-mapa-detalle")).toBe(true);
    await captura(page, "TC-1352", "o7-fin-de-acto-1280x720");
    await evidencia(page, "fin-de-acto-jefe");
  });

  test("TC-1353 [error] una senda guardada con actos de 4 etapas avisa, no se continúa y no se borra", async ({
    page,
    evidencia,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const ctx = sendaCtx();
    const corta = {
      ...ctx,
      config: { ...ctx.config, actos: ctx.config.actos.map((a) => ({ ...a, etapas: 4 })) },
    };
    const r = createRun(corta, {
      seed: 20261210,
      companyId: "guardia",
      muertePermanente: true,
      desbloqueos: todosLosDesbloqueos(),
    });
    if (!r.ok) throw new Error(r.code);
    const texto = serializeRun(r.run);
    await inyectar(page, texto);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    const aviso = page.getByTestId("senda-guardado-invalido");
    await expect(aviso).toHaveAttribute("data-code", "ACTOS_DISTINTOS");
    await expect(aviso).toContainText("actos más cortos");
    await expect(page.getByTestId("senda-continuar")).toHaveCount(0);
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBe(texto);
    await captura(page, "TC-1353", "o7-aviso-compatibilidad");
    await evidencia(page, "aviso-actos-distintos");
  });
});
