// Ola 6, hallazgos de combate (okf/plan/PLAN-olas-5-a-8.md): A-05 recompensa de la batalla, A-12 terrenos, A-13
// Esperar/Terminar/«¡A por ellos!», A-14 sin jerga, A-15 participación, A-16 aviso de muerte en el modo clásico y A-11
// tutorial. Batallas de La Senda retomadas en una situación exacta (combate-fixtures.ts) a 1280×720 y 960×640; las
// cifras se comparan con el núcleo (DEC-079). Evidencias: tests/evidence/<fecha>/OLA6/<TC>/ y copia o6-* en
// okf/arte/exp-arte (PD_CAPTURAS).
import type { Page } from "@playwright/test";
import type { Cell } from "../../packages/rules-core/src/index";
import {
  effectiveConfig,
  fallRisks,
  previewBattleReward,
  type RunState,
} from "../../packages/senda/src/index";
import { escenario } from "./combate-fixtures";
import { cajaDe, expect, puntoDe, test } from "./ola6";
import { CARGA, listo, PANTALLAS, senalar } from "./ola31";
import {
  CLAVE_BATALLA,
  continuar,
  deNoche,
  enModo,
  inyectar,
  inyectarBatalla,
  marchar,
  nueva,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";

/** Jerga prohibida en un texto para el jugador: coordenadas, ids del catálogo, códigos del núcleo y «bando A/B». */
const JERGA =
  /\(\d+,\s*\d+\)|\b(state|unit|weapon|spell|terrain)\.[a-z_]+|\b[A-Z]{2,}_[A-Z_]+\b|bando [AB]\b/;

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

/** La casilla cae sobre el lienzo del tablero (sin ventana ni botón encima). */
async function libreEnLienzo(page: Page, c: Cell): Promise<boolean> {
  const p = await puntoDe(page, c);
  return page.evaluate(
    ({ x, y }) => {
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false;
      return document.elementFromPoint(x, y)?.tagName === "CANVAS";
    },
    { x: p.x, y: p.y },
  );
}

/** Pulsa «Mover» y la primera casilla de `cs` que sea destino y esté a la vista sobre el lienzo. */
async function pulsarDestino(page: Page, cs: readonly Cell[]): Promise<Cell> {
  await page.getByTestId("accion-mover").click();
  await expect
    .poll(async () =>
      JSON.parse((await page.getByTestId("tablero").getAttribute("data-resaltados-mover")) ?? "[]"),
    )
    .not.toEqual([]);
  await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
  const destinos = JSON.parse(
    (await page.getByTestId("tablero").getAttribute("data-resaltados-mover")) ?? "[]",
  ) as Cell[];
  for (const c of cs) {
    if (!destinos.some((d) => d[0] === c[0] && d[1] === c[1])) continue;
    if (!(await libreEnLienzo(page, c))) continue;
    const p = await puntoDe(page, c);
    await page.mouse.click(p.x, p.y);
    return c;
  }
  throw new Error("ningún destino a la vista");
}

for (const v of PANTALLAS) {
  test.describe(`${v.width}×${v.height}`, () => {
    test.use({ viewport: v });

    test(`TC-1410 A-05 la recompensa de la batalla (base, bono de rapidez y botín nocturno) se ve antes y durante la batalla (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(150_000);
      const ctx = sendaCtx();
      // Antes: despliegue de día.
      const dia = marchar(nueva());
      const pd = previewBattleReward(ctx, dia, 0);
      if (!pd) throw new Error("sin recompensa prevista");
      await inyectar(page, dia);
      await continuar(page);
      const prev = page.getByTestId("senda-recompensa-prevista");
      await expect(prev).toBeVisible(CARGA);
      await expect(prev).toHaveAttribute("data-total", String(pd.total));
      await expect(prev).toHaveAttribute("data-rapidez", String(pd.rapidez));
      await expect(prev).toHaveAttribute("data-noche", "false");
      await expect(prev).toContainText(`Ganar da hasta ${pd.total} provisiones`);
      await expect(prev).toContainText(`Bono de rapidez: +${pd.rapidez} si ganas hasta la UT`);
      await expect(prev).toContainText("De noche, ganar daría un +25 % más (botín nocturno).");
      await evidencia(page, "despliegue-de-dia");

      // Antes: despliegue de noche, con el botín nocturno sumado.
      const noche = marchar(deNoche(nueva()));
      const pn = previewBattleReward(ctx, noche, 0);
      if (!pn) throw new Error("sin recompensa nocturna");
      expect(pn.noche).toBe(true);
      await reemplazar(page, noche);
      await continuar(page);
      await expect(prev).toHaveAttribute("data-noche", "true", CARGA);
      await expect(prev).toHaveAttribute("data-total", String(pn.total));
      await expect(prev).toContainText(
        `Botín nocturno: +25 % por ganar de noche (+${pn.nocturno}).`,
      );
      await evidencia(page, "despliegue-de-noche");

      // Durante: el chip de la batalla da la recompensa con las UT que lleva la batalla.
      const { e } = base();
      const l = e.listo();
      await reemplazar(page, l.run);
      await page.evaluate(([k, v]) => window.localStorage.setItem(k, v), [
        CLAVE_BATALLA,
        l.registro,
      ] as const);
      await page.goto("/?modo=senda&ia=40");
      await page.getByTestId("senda-continuar").click();
      await listo(page);
      const chip = page.getByTestId("senda-batalla-recompensa");
      await expect(chip).toBeVisible();
      const ut = Number(await page.getByTestId("medidor-tramo").getAttribute("data-ut"));
      const pb = previewBattleReward(ctx, l.run, ut);
      if (!pb) throw new Error("sin recompensa en la batalla");
      await expect(chip).toHaveAttribute("data-total", String(pb.total));
      await expect(chip).toHaveAttribute("data-rapidez", String(pb.rapidez));
      await expect(chip).toContainText(`+${pb.total}`);
      await expect(chip).toContainText(`Ganar ahora daría ${pb.total} provisiones`);
      // DEC-121: el chip sigue en una fila y el combate cabe sin scroll.
      expect((await cajaDe(page, ".cc-chip"))?.h ?? 999).toBeLessThanOrEqual(48);
      await sinScroll(page, ".cc-menu");
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
        v.height,
      );
      await chip.hover();
      await expect(page.locator(".senda-recompensa-ayuda").first()).toBeVisible();
      await evidencia(page, "batalla-recompensa-en-el-chip");
    });

    test(`TC-1411 A-12 qué hace cada terreno: el árbol es transitable, en el bocadillo de la casilla y en la leyenda (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const { e } = base();
      const l = e.listo();
      const s = l.state;
      // Casillas vacías de árbol y de roca, de la más cercana a la activa a la más lejana.
      const ocupada = (c: Cell) =>
        Object.values(s.units).some((u) => u.alive && u.pos[0] === c[0] && u.pos[1] === c[1]);
      const deTerreno = (tid: string): Cell[] => {
        const out: Cell[] = [];
        s.map.terrain.forEach((fila, y) =>
          fila.forEach((t, x) => {
            if (t === tid && !ocupada([x, y])) out.push([x, y]);
          }),
        );
        return out.sort(
          (a, b) =>
            Math.abs(a[0] - ASESINO[0]) +
            Math.abs(a[1] - ASESINO[1]) -
            (Math.abs(b[0] - ASESINO[0]) + Math.abs(b[1] - ASESINO[1])),
        );
      };
      const arboles = deTerreno("terrain.tree");
      expect(arboles.length, "el mapa de la batalla tiene árboles").toBeGreaterThan(0);
      await abrir(page, l);
      await page.mouse.move(2, 2);
      // El tablero isométrico atribuye el puntero a la figura que tapa la casilla (unidad, roca alta): se prueba con los
      // árboles a la vista hasta que el bocadillo es el de esa casilla.
      const casilla = page.getByTestId("casilla-terreno");
      let arbol: Cell | null = null;
      for (const c of arboles) {
        if (!(await libreEnLienzo(page, c))) continue;
        await senalar(page, c);
        const ok = await casilla
          .locator('[data-terreno="terrain.tree"]')
          .waitFor({ timeout: 1500 })
          .then(() => true)
          .catch(() => false);
        if (ok) {
          arbol = c;
          break;
        }
        await page.mouse.move(2, 2);
      }
      if (!arbol) throw new Error("ningún árbol a la vista");
      await expect(casilla).toBeVisible();
      await expect(casilla).toContainText("Árbol");
      await expect(casilla).toContainText("Transitable: entrar cuesta 1 punto de movimiento");
      await expect(casilla).toContainText("No tapa ni protege");
      await evidencia(page, "bocadillo-del-arbol");

      // Leyenda: los terrenos del mapa con lo que hacen.
      if ((await page.getByTestId("capa-leyenda").count()) === 0)
        await page.getByTestId("cc-leyenda-tablero").click();
      const ley = page.locator('[data-testid="capa-terreno"][data-terreno="terrain.tree"]');
      await expect(ley).toBeVisible();
      await expect(ley).toContainText("Árbol: transitable, cuesta 1");
      await expect(ley).toHaveAttribute("data-transitable", "true");
      const roca = page.locator('[data-testid="capa-terreno"][data-terreno="terrain.rock"]');
      if ((await roca.count()) > 0) await expect(roca).toContainText("Roca: transitable, cuesta 3");
      await evidencia(page, "leyenda-con-terrenos");
    });

    test(`TC-1412 A-13 Esperar y Terminar explican su diferencia y «¡A por ellos!» muestra probabilidad y premio (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const { e } = base();
      e.mover("B1", [8, 8]);
      await abrir(page, e.listo());
      await page.mouse.move(2, 2);
      const esperar = page.getByTestId("accion-cuando-esperar");
      const terminar = page.getByTestId("accion-cuando-terminar");
      const cargar = page.getByTestId("accion-cuando-cargar");
      await expect(esperar).toHaveText(/^suma \d+ UT$/);
      await expect(terminar).toHaveText("sin actuar: como Esperar");
      await expect(cargar).toHaveText(/^\d+ %: 1 paso extra$/);
      await expect(page.getByTestId("accion-esperar")).toHaveAttribute(
        "title",
        /suma \d+ UT a lo que ya has gastado/,
      );
      await expect(page.getByTestId("accion-terminar")).toHaveAttribute(
        "title",
        /cuesta lo mismo que Esperar/,
      );
      await expect(page.getByTestId("accion-cargar")).toHaveAttribute(
        "title",
        /Intento 1 de \d+: \d+ % de acertar\. Si sale, ganas 1 paso extra gratis.*Si falla, la activación acaba con \d+ UT/,
      );
      // DEC-121: el menú sigue cabiendo sin scroll.
      await sinScroll(page, ".cc-menu");
      await evidencia(page, "sin-actuar");

      // Tras mover (borrador): Terminar ya no suma nada; Esperar sí.
      await page.getByTestId("accion-mover").click();
      const destinos = JSON.parse(
        (await page.getByTestId("tablero").getAttribute("data-resaltados-mover")) ?? "[]",
      ) as Cell[];
      let destino: Cell | null = null;
      for (const c of destinos)
        if (await libreEnLienzo(page, c)) {
          destino = c;
          break;
        }
      if (!destino) throw new Error("sin destino a la vista");
      const p = await puntoDe(page, destino);
      await page.mouse.click(p.x, p.y);
      await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false", CARGA);
      await expect(terminar).toHaveText("no suma UT", CARGA);
      await expect(page.getByTestId("accion-terminar")).toContainText("0 UT");
      await expect(page.getByTestId("accion-terminar")).toHaveAttribute("title", /sin sumar nada/);
      await page.mouse.move(2, 2);
      await evidencia(page, "tras-mover");
    });

    test(`TC-1413 A-14 sin jerga en los textos de combate: ni coordenadas, ni códigos, ni «bando A/B» (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(150_000);
      // Una batalla de La Senda que avanza con la IA: el registro, la unidad activa y la ficha.
      const { e } = base();
      await abrir(page, e.listo());
      await page.getByTestId("accion-esperar").click();
      await listo(page);
      const lineas = await page.getByTestId("registro-linea").allTextContents();
      expect(lineas.length).toBeGreaterThan(0);
      for (const t of lineas) expect(t, t).not.toMatch(JERGA);
      const activa = (await page.getByTestId("unidad-activa").textContent()) ?? "";
      expect(activa).not.toMatch(JERGA);
      await evidencia(page, "registro-sin-jerga");

      // Un rechazo se explica en palabras; el código solo va en data-motivo.
      await page.goto("/?modo=practica&rechazar=Wait&anim=0&ia=0");
      await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
      await page.getByTestId("accion-esperar").click();
      const aviso = page.getByTestId("aviso-rechazo");
      await expect(aviso).toBeVisible();
      await expect(aviso).toHaveAttribute("data-motivo", "RECHAZO_DE_PRUEBA");
      await expect(aviso).toContainText(
        "No se puede: Rechazo configurado en el servidor de prueba",
      );
      expect((await aviso.textContent()) ?? "").not.toMatch(JERGA);
      await evidencia(page, "rechazo-en-palabras");

      // Hot-seat: el turno y el fin nombran el bando por su color.
      await page.goto("/?modo=hotseat&anim=0&ia=0");
      await expect(page.getByTestId("turno")).toContainText(/Turno del bando (azul|rojo)/, CARGA);
      await evidencia(page, "turno-por-color");
    });

    test(`TC-1414 A-15 qué cuenta como participar y marca en quien ya ha participado (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(150_000);
      const { e, as } = base();
      await abrir(page, e.listo(), "ia=40&anim=0");
      // Antes de actuar nadie ha participado: las filas propias llevan la marca apagada.
      const marcas = page.getByTestId("tl-participa");
      await expect(marcas.first()).toBeAttached();
      for (const m of await marcas.all())
        await expect(m).toHaveAttribute("data-participa", "false");
      // La regla, en la leyenda del tablero.
      if ((await page.getByTestId("capa-leyenda").count()) === 0)
        await page.getByTestId("cc-leyenda-tablero").click();
      await expect(page.getByTestId("capa-participa")).toContainText(
        "Ya ha participado: ganará Experiencia",
      );
      await evidencia(page, "nadie-ha-participado");

      // El Asesino ataca: participa y su fila lleva la marca.
      await page.getByTestId("accion-weapon.poisoned_knife").click();
      const p = await puntoDe(page, [...PRESA]);
      await page.mouse.click(p.x, p.y);
      const suya = page.locator(`[data-testid="tl-participa"][data-unidad="${as}"]`).first();
      await expect(suya).toHaveAttribute("data-participa", "true", CARGA);
      await expect(suya).toBeVisible();
      await listo(page);
      await page.mouse.move(2, 2);
      await evidencia(page, "el-asesino-ha-participado");
    });

    test(`TC-1415 A-16 en el modo clásico el despliegue avisa de que una malherida con las cicatrices llenas muere si cae (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const ctx = sendaCtx();
      const max = effectiveConfig(ctx, 0).caidas.maxCicatrices;
      const clasica = enModo(true);
      const [u1, u2] = clasica.compania;
      if (!u1 || !u2) throw new Error("compañía corta");
      const llenas = Array.from({ length: max }, () => ({ id: "cojera", attr: null }));
      const run: RunState = marchar({
        ...clasica,
        compania: clasica.compania.map((u) =>
          u.key === u1.key
            ? { ...u, pv: 1, cicatrices: llenas }
            : u.key === u2.key
              ? { ...u, pv: 1 }
              : u,
        ),
      });
      const riesgos = fallRisks(ctx, run);
      expect(riesgos[u1.key]).toBe("muerte");
      expect(riesgos[u2.key]).toBe("cicatriz");
      await inyectar(page, run);
      await continuar(page);
      await expect(page.getByTestId("senda-despliegue")).toBeVisible(CARGA);
      await expect(page.getByTestId(`senda-riesgo-muerte-${u1.key}`)).toBeVisible();
      await expect(page.getByTestId(`senda-riesgo-muerte-${u2.key}`)).toHaveCount(0);
      // Si está entre las elegidas, el aviso va junto a «Empezar la batalla».
      const desplegada = await page
        .getByTestId(`senda-despliegue-${u1.key}`)
        .getAttribute("data-estado");
      if (desplegada !== "batalla") await page.getByTestId(`senda-desplegar-${u1.key}`).click();
      const aviso = page.getByTestId("senda-aviso-riesgo-muerte");
      await expect(aviso).toBeVisible();
      await expect(aviso).toContainText(`${u1.nombre} está malherida y con las cicatrices llenas`);
      await expect(aviso).toContainText("muere");
      // La ventana de la unidad lo explica.
      await page.getByTestId(`senda-desplegar-${u1.key}`).focus();
      await expect(page.getByTestId(`senda-aviso-muerte-${u1.key}`)).toContainText(
        "si cae en esta batalla, muere",
      );
      await evidencia(page, "aviso-de-muerte");
      await page.getByTestId(`senda-desplegar-${u2.key}`).focus();
      await expect(page.getByTestId(`senda-aviso-cicatriz-${u2.key}`)).toContainText(
        "se llevará una cicatriz",
      );
      await evidencia(page, "malherida-solo-cicatriz");

      // [alternativo] Con muerte permanente no hay calavera de riesgo (toda caída es la muerte).
      const permanente = marchar({
        ...nueva(),
        compania: nueva().compania.map((u, i) =>
          i === 0 ? { ...u, pv: 1, cicatrices: llenas } : u,
        ),
      });
      expect(fallRisks(ctx, permanente)).toEqual({});
      await reemplazar(page, permanente);
      await continuar(page);
      await expect(page.getByTestId("senda-despliegue")).toBeVisible(CARGA);
      await expect(page.locator('[data-testid^="senda-riesgo-muerte-"]')).toHaveCount(0);
      await expect(page.getByTestId("senda-aviso-riesgo-muerte")).toHaveCount(0);
    });
  });
}

test.describe("A-11 tutorial", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("TC-1416 A-11 tutorial con el vocabulario nuevo: lecciones 6 (intención y peligro) y 8 («¡A por ellos!») hasta «Tutorial completado»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    const guia = page.getByTestId("guia-tutorial");
    // Menú: ocho lecciones.
    await page.goto("/?modo=tutorial&anim=0&ia=0");
    await expect(page.getByTestId("tutorial-menu")).toBeVisible(CARGA);
    for (const n of [6, 7, 8])
      await expect(page.getByTestId(`tutorial-leccion-${n}`)).toBeVisible();
    const menu = (await page.getByTestId("tutorial-menu").textContent()) ?? "";
    expect(menu).not.toMatch(/pila de activación|fila fantasma|bando A/);
    expect(menu).toContain("cola de turnos");
    await evidencia(page, "menu-con-ocho-lecciones");

    // Lección 6: la intención del Goliath en la cola, la zona de peligro y salir de ella.
    await page.goto("/?modo=tutorial&leccion=6&anim=0&ia=0");
    await expect(guia).toHaveAttribute("data-leccion", "6", CARGA);
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await expect(page.getByTestId("tl-intencion").first()).toBeVisible();
    await page.getByTestId("zona-peligro").click();
    await evidencia(page, "leccion-6-intencion-y-peligro");
    // Una de las casillas fuera del peligro (las de la guía) que esté a la vista.
    await pulsarDestino(page, [
      [2, 2],
      [3, 1],
      [3, 3],
      [2, 1],
      [2, 3],
      [4, 0],
      [3, 0],
      [2, 4],
    ]);
    await expect(guia).toHaveAttribute("data-paso", "2", CARGA);
    await expect(page.getByTestId("accion-cuando-terminar")).toHaveText("no suma UT");
    await page.getByTestId("accion-terminar").hover();
    await evidencia(page, "leccion-6-terminar-no-suma");
    await page.getByTestId("accion-terminar").click();
    await expect(guia).toHaveAttribute("data-completa", "true", CARGA);
    await expect(page.getByTestId("guia-siguiente")).toHaveAttribute("href", /leccion=7/);
    await evidencia(page, "leccion-6-completada");

    // Lección 8: mover, «¡A por ellos!» con su probabilidad y premio, y el final del tutorial.
    await page.goto("/?modo=tutorial&leccion=8&anim=0&ia=0");
    await expect(guia).toHaveAttribute("data-leccion", "8", CARGA);
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await pulsarDestino(page, [
      [5, 2],
      [4, 2],
      [3, 2],
      [4, 1],
      [4, 3],
    ]);
    await expect(guia).toHaveAttribute("data-paso", "2", CARGA);
    await expect(page.getByTestId("accion-cuando-cargar")).toHaveText(/^\d+ %: 1 paso extra$/);
    await page.getByTestId("accion-cargar").hover();
    await evidencia(page, "leccion-8-a-por-ellos");
    await page.getByTestId("accion-cargar").click();
    for (let i = 0; i < 10; i++) {
      if ((await guia.getAttribute("data-completa")) === "true") break;
      const terminar = page.getByTestId("accion-terminar");
      if ((await page.getByTestId("turno").getAttribute("data-mi-turno")) === "true")
        await terminar.click().catch(() => undefined);
      await page.waitForTimeout(300);
    }
    await expect(guia).toHaveAttribute("data-completa", "true", CARGA);
    await expect(page.getByTestId("tutorial-completado")).toContainText(
      "la intención y el peligro, los estados y «¡A por ellos!»",
    );
    await evidencia(page, "tutorial-completado");
  });
});
