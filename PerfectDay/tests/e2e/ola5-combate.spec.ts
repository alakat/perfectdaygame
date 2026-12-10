// Ola 5, pulido del combate (okf/plan/PLAN-olas-5-a-8.md). Batallas de La Senda retomadas en una situación exacta
// (combate-fixtures.ts) a 1280×720 y 960×640: daño del menú recortado (DEC-120), combate que cabe sin scroll
// (DEC-121), ficha con estados al cambiar de unidad (DEC-120), intención con el veneno previo (DEC-122), detalle del
// peligro en táctil (DEC-120), cabecera que espera al final (DEC-120), aviso breve bajo el chip y cámara en la zona
// útil (DEC-121). Evidencias: tests/evidence/<fecha>/OLA5/<TC>/ y copia o5-* en okf/arte/exp-arte.
import type { Page } from "@playwright/test";
import { battleSetup } from "../../packages/senda/src/index";
import { escenario } from "./combate-fixtures";
import { cajaDe, expect, puntoDe, test } from "./ola5";
import { CARGA, listo, PANTALLAS, pulsarCasilla, senalar, V2 } from "./ola31";
import {
  companiaLlena,
  conPrimeraParada,
  desplegarTodas,
  inyectar,
  inyectarBatalla,
  marchar,
  nueva,
  sendaCtx,
} from "./senda-fixtures";

const ASESINO = [3, 3] as const;
const PRESA = [4, 3] as const;

/** Escena base: el Asesino activo junto al primer rival (B1); el resto, más tarde. */
function base() {
  const e = escenario();
  const as = e.id("unit.assassin");
  e.mover(as, [...ASESINO]).mover("B1", [...PRESA]);
  e.activarEn(as, 1).activarEn("B1", 40).activarEn("B2", 41);
  for (const id of Object.keys(e.state.units))
    if (id !== as && id.startsWith("A")) e.activarEn(id, 30);
  return { e, as };
}

async function abrir(
  page: Page,
  l: ReturnType<ReturnType<typeof escenario>["listo"]>,
  q = "ia=40",
) {
  await inyectarBatalla(page, l);
  await page.goto(`/?modo=senda&${q}`);
  await page.getByTestId("senda-continuar").click();
  await listo(page);
}

/** El elemento no hace scroll: todo su contenido cabe en su alto. */
async function sinScroll(page: Page, selector: string) {
  const c = await cajaDe(page, selector);
  expect(c, selector).not.toBeNull();
  expect(c?.sh ?? 0, `${selector} sin scroll`).toBeLessThanOrEqual((c?.ch ?? 0) + 1);
}

for (const v of PANTALLAS) {
  test.describe(`${v.width}×${v.height}`, () => {
    test.use({ viewport: v });

    test(`TC-1310 el daño del menú contra el objetivo señalado no pasa de la vida que le queda (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const { e } = base();
      e.dejarEnPv("B1", 6);
      await abrir(page, e.listo());
      // Sin señalar a nadie: el daño de referencia (contra el enemigo más cercano), también recortado.
      await page.mouse.move(2, 2);
      const dano = page.getByTestId("accion-dano-weapon.poisoned_knife");
      await expect(dano).toBeVisible();
      // Al señalar al Acechador herido, la cifra es su vida (6), como en el pronóstico.
      await senalar(page, [...PRESA]);
      await expect(dano).toHaveAttribute("data-contra", "B1");
      await expect(dano.locator("strong")).toHaveText("6");
      await expect(dano).toHaveAttribute("title", /6 PV \(de \d+/);
      await evidencia(page, "menu-recortado-a-6");
      // Con el arma elegida, el bocadillo dice lo mismo.
      await page.getByTestId("accion-weapon.poisoned_knife").click();
      await senalar(page, [...PRESA]);
      await expect(page.getByTestId("cc-bocadillo-cifra")).toContainText("6");
      await evidencia(page, "bocadillo-igual");
    });

    test(`TC-1311 la batalla de La Senda cabe sin scroll en el menú ni en la cola y sin desplazar la página (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      // El Asesino: su menú es de los más largos (dos dagas, sin objetivo al alcance).
      const { e } = base();
      e.mover("B1", [8, 8]);
      await abrir(page, e.listo());
      await page.mouse.move(2, 2);
      await sinScroll(page, ".cc-menu");
      await sinScroll(page, ".tl-lista");
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        v.height,
      );
      // Lo de arriba: sin la franja del logotipo; el chip de la batalla, en una fila.
      await expect(page.locator(".app > .cabecera")).toBeHidden();
      expect((await cajaDe(page, ".cc-chip"))?.h ?? 999).toBeLessThanOrEqual(48);
      // La ventana de la unidad conserva su cabecera (DEC-103) y entra en la pantalla.
      const unidad = await cajaDe(page, ".cc-unidad");
      expect(unidad?.h ?? 0).toBeGreaterThanOrEqual(100);
      expect(unidad?.bottom ?? 9999).toBeLessThanOrEqual(v.height);
      // El texto completo de la cabecera sigue ahí (tooltip y lector de pantalla).
      await expect(page.getByTestId("senda-batalla-aviso-derrota")).toContainText(
        "Perder o empatar termina la senda",
      );
      await evidencia(page, "asesino-sin-scroll");
    });

    test(`TC-1311 [alternativo] con la compañía llena y sus tres plazas desplegadas, la cola de turnos cabe (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      // Una batalla normal: las plazas de despliegue de partida (3) y el rival de la primera parada.
      const run = desplegarTodas(marchar(conPrimeraParada("batalla", companiaLlena(nueva()))));
      await inyectar(page, run);
      await page.goto("/?modo=senda&ia=40&anim=0");
      await page.getByTestId("senda-continuar").click();
      await listo(page);
      await page.mouse.move(2, 2);
      expect(await page.locator(".tl-lista > li").count()).toBeGreaterThanOrEqual(6);
      await sinScroll(page, ".tl-lista");
      await sinScroll(page, ".cc-menu");
      // La compañía de la cabecera: el sprite en lugar del nombre (que sigue para el lector de pantalla).
      await expect(page.locator(".senda-resumen-retrato").first()).toBeVisible();
      await expect(page.getByTestId("senda-compania-resumen")).toContainText(
        run.compania[0]?.nombre ?? "",
      );
      await evidencia(page, "siete-turnos-sin-scroll");
    });

    test(`TC-1312 la ficha abierta desde la batalla conserva los estados al cambiar de unidad con las flechas (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const { e, as } = base();
      const mago = e.id("unit.mage");
      e.estado(as, "state.poisoned").estado(mago, "state.paralyzed");
      const l = e.listo();
      const claves = battleSetup(sendaCtx(), l.run).unidades;
      const esperado: Record<string, string> = {};
      for (const [mid, key] of Object.entries(claves))
        esperado[key] = mid === as ? "state.poisoned" : mid === mago ? "state.paralyzed" : "";
      await abrir(page, l);
      await page.locator(".cc-unidad").getByTestId("accion-ficha-completa").click();
      const ficha = page.getByTestId("senda-ficha");
      await expect(ficha).toBeVisible();
      const vistos: Record<string, string> = {};
      for (let i = 0; i < 3; i++) {
        const key = (await ficha.locator(".senda-ficha").getAttribute("data-unidad")) ?? "";
        const lista = ficha.getByTestId("estados-lista");
        vistos[key] = (await lista.count())
          ? ((await lista.getAttribute("data-estados")) ?? "")
          : "";
        await evidencia(page, `ficha-${i + 1}`);
        await ficha.getByTestId("senda-ficha-siguiente").click();
      }
      expect(vistos).toEqual(esperado);
      // Y hacia atrás, también.
      await ficha.getByTestId("senda-ficha-anterior").click();
      const k = (await ficha.locator(".senda-ficha").getAttribute("data-unidad")) ?? "";
      if (esperado[k])
        await expect(ficha.getByTestId("estados-lista")).toHaveAttribute(
          "data-estados",
          esperado[k] ?? "",
        );
      else await expect(ficha.getByTestId("estados-lista")).toHaveCount(0);
    });

    test(`TC-1313 la intención del rival tiene en cuenta su veneno: si cae antes de actuar, la cola lo dice y no hay pastilla (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const { e } = base();
      // B1 envenenado con 1 PV: el veneno actúa en la UT 35, antes de su activación (UT 40).
      e.dejarEnPv("B1", 1).estado("B1", "state.poisoned", 70, 35);
      await abrir(page, e.listo());
      await page.mouse.move(2, 2);
      const fila = page.locator('[data-testid="tl-intencion-otra"][data-unidad="B1"]');
      await expect(fila).toHaveText(/cae antes de actuar/);
      await expect(page.locator('[data-testid="cc-intencion"][data-unidad="B1"]')).toHaveCount(0);
      // B2 (sin veneno) sí enseña su intención.
      await expect(page.locator('[data-testid^="tl-intencion"][data-unidad="B2"]')).not.toHaveCount(
        0,
      );
      await evidencia(page, "cae-antes-de-actuar");
    });

    test(`TC-1316 el aviso breve sale bajo el chip de la batalla, sin taparlo (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const { e } = base();
      await abrir(page, e.listo(), "ia=2000&anim=0.3");
      await page.getByTestId("accion-weapon.poisoned_knife").click();
      await pulsarCasilla(page, [...PRESA]);
      const aviso = page.getByTestId("notificacion").first();
      await expect(aviso).toBeVisible(CARGA);
      await evidencia(page, "aviso-bajo-el-chip");
      const chip = await cajaDe(page, ".cc-chip");
      const notas = await cajaDe(page, ".notificaciones");
      expect(notas?.y ?? 0).toBeGreaterThanOrEqual(chip?.bottom ?? 9999);
    });
  });
}

test.describe("táctil", () => {
  test.use({ hasTouch: true, viewport: { width: 960, height: 640 } });

  test("TC-1314 con la zona de peligro encendida, un toque en una casilla enseña quién la amenaza; otro toque lo cierra", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const { e } = base();
    await abrir(page, e.listo());
    const tocar = async (c: readonly [number, number]) => {
      const p = await puntoDe(page, c);
      await page.touchscreen.tap(p.x, p.y);
    };
    // Con la zona apagada, un toque en una casilla vacía no enseña nada.
    const candidatas = [
      [4, 4],
      [5, 3],
      [4, 2],
      [2, 3],
    ] as const;
    await tocar(candidatas[0]);
    await expect(page.getByTestId("peligro-casilla")).toHaveCount(0);
    await page.getByTestId("zona-peligro").tap();
    await expect(page.getByTestId("zona-peligro")).toHaveAttribute("aria-pressed", "true");
    let tocada: readonly [number, number] | null = null;
    for (const c of candidatas) {
      await tocar(c);
      if ((await page.getByTestId("peligro-casilla").count()) > 0) {
        tocada = c;
        break;
      }
    }
    expect(tocada, "alguna casilla amenazada").not.toBeNull();
    const card = page.getByTestId("peligro-casilla");
    await expect(card.locator(".cc-peligro-detalle")).toHaveAttribute(
      "data-celda",
      `${tocada?.[0]},${tocada?.[1]}`,
    );
    await expect(card.getByTestId("peligro-fila").first()).toBeVisible();
    await evidencia(page, "toque-ensena-peligro");
    // El segundo toque en la misma casilla lo cierra; nada se ha enviado.
    if (tocada) await tocar(tocada);
    await expect(page.getByTestId("peligro-casilla")).toHaveCount(0);
    await evidencia(page, "segundo-toque-cierra");
  });
});

test.describe("1280×720", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("TC-1315 la cabecera de La Senda espera a que el tablero enseñe el final de la batalla", async ({
    page,
    evidencia,
  }) => {
    // Con v1 el golpe tiene tirada y puede fallar (la batalla no terminaría): el camino lo cubren las reglas v2.
    test.skip(!V2, "con v1 la daga puede fallar y la batalla no termina con este golpe");
    test.setTimeout(150_000);
    const { e } = base();
    // El último rival con 1 PV junto al Asesino: el golpe termina la batalla.
    e.derribar("B2").dejarEnPv("B1", 1);
    await abrir(page, e.listo(), "ia=40&anim=1");
    const reloj = page.getByTestId("senda-reloj");
    const antes = await reloj.getAttribute("data-reloj");
    await page.getByTestId("accion-weapon.poisoned_knife").click();
    await pulsarCasilla(page, [...PRESA]);
    // Mientras el tablero anima el golpe, la cabecera sigue con la senda de antes.
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "true", CARGA);
    expect(await reloj.getAttribute("data-reloj")).toBe(antes);
    await evidencia(page, "golpe-animandose-cabecera-quieta");
    // Al verse el final, la cabecera ya enseña la senda resuelta (el reloj avanza con los tramos gastados).
    await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
    await expect(reloj).not.toHaveAttribute("data-reloj", antes ?? "", CARGA);
    await evidencia(page, "final-a-la-vista-cabecera-al-dia");
  });

  test("TC-1317 la cámara deja la unidad activa y su objetivo en la zona que no tapan el menú ni la cabecera", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const libre = async (c: readonly [number, number]) => {
      const p = await puntoDe(page, c);
      return page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === "CANVAS", [
        p.x,
        p.y,
      ] as const);
    };
    // Práctica 10×10 (la acción cabe en el escenario): la activa no queda bajo el menú ni bajo el chip.
    await page.goto("/?modo=practica&semilla=11&ia=40&anim=0");
    await listo(page);
    for (let i = 0; i < 4; i++) {
      const pos = (await page.getByTestId("unidad-activa").getAttribute("data-pos")) ?? "0,0";
      const c = pos.split(",").map(Number) as [number, number];
      expect(await libre(c), `activa en ${pos}`).toBe(true);
      const izq = await cajaDe(page, ".cc-izquierda");
      const p = await puntoDe(page, c);
      expect(p.x).toBeGreaterThan(izq?.right ?? 0);
      if (i === 0) await evidencia(page, "practica-activa-en-la-zona-util");
      await page.getByTestId("accion-esperar").click();
      await listo(page);
    }
    // La Senda: la activa y su objetivo, a la vista.
    const { e } = base();
    await abrir(page, e.listo());
    expect(await libre([...ASESINO])).toBe(true);
    expect(await libre([...PRESA])).toBe(true);
    await evidencia(page, "senda-activa-y-objetivo-a-la-vista");
  });
});

test("TC-1311 [alternativo] a 1440×900 la batalla de La Senda sigue igual: menú y cola sin scroll y cabecera en una fila", async ({
  page,
  evidencia,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const { e } = base();
  await abrir(page, e.listo());
  await page.mouse.move(2, 2);
  await sinScroll(page, ".cc-menu");
  await sinScroll(page, ".tl-lista");
  expect((await cajaDe(page, "[data-testid=senda-cabecera]"))?.h ?? 999).toBeLessThanOrEqual(56);
  await evidencia(page, "1440-sin-cambios");
});
