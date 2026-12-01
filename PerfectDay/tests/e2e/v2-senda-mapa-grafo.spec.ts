// La Senda v2, carril C (R2, C2-01): mapa rehecho como grafo (ESP-011 §5.5). Iconos grandes por parada, «Estás
// aquí» con el retrato de la compañía, elegibles latiendo, caminos con una marca por tramo, panel de detalle con la
// llegada, la luz por unidad y, en combate, la plantilla del rival con sus asaltos y avisos (todo de `arrivals()`), y
// tira de compañía con tarjetas que abren la ficha. La lista textual de etapas desaparece.
import { arrivals, effectiveConfig, rivalCatalog } from "../../packages/senda/src/index";
import { formatFranja, formatTramos } from "../../apps/client/src/game/senda/format";
import { expect, test } from "./evidence";
import {
  conRivalQue,
  continuar,
  elegirParada,
  inyectar,
  nueva,
  sendaCtx,
  trasLaPrimeraParada,
} from "./senda-fixtures";
import { abrirCompania } from "./cartucho-b";

test.describe("La Senda v2: mapa como grafo", () => {
  test("TC-710 grafo con iconos, «Estás aquí», elegibles latiendo, marcas por tramo y tira de compañía", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = trasLaPrimeraParada(nueva());
    const llegadas = arrivals(ctx, run);
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await evidencia(page, "mapa-al-entrar");
    // La lista textual de etapas ya no existe.
    await expect(page.locator('[data-testid^="senda-parada-"]')).toHaveCount(0);
    // Un nodo con icono grande por parada del acto; la actual lleva «Estás aquí» con el retrato.
    const actual = run.visitadas.at(-1) ?? "";
    const nodoActual = page.getByTestId(`senda-nodo-${actual}`);
    await expect(nodoActual).toHaveAttribute("data-estado", "actual");
    await expect(nodoActual.getByTestId("senda-estas-aqui")).toContainText("Estás aquí");
    await expect(
      nodoActual.locator("[data-sprite]") /* EXP-CARTUCHO (DEC-087): sprite, no retrato */,
    ).toHaveCount(1);
    for (const p of Object.values(run.paradas).filter((x) => x.acto === 1))
      await expect(
        page.getByTestId(`senda-nodo-${p.id}`).locator(".senda-nodo-icono[data-icono]"),
      ).toHaveAttribute("data-icono", /^ui\.senda\./);
    // Las elegibles laten; las demás no.
    for (const l of llegadas)
      await expect(
        page.getByTestId(`senda-nodo-${l.paradaId}`).locator(".senda-nodo-latido"),
      ).toHaveCount(1);
    await expect(page.locator(".senda-nodo-latido")).toHaveCount(llegadas.length);
    // Cada camino lleva una marca por tramo de marcha.
    const p0 = run.paradas[actual];
    for (const c of p0?.siguientes ?? []) {
      const camino = page.getByTestId(`senda-camino-${actual}-${c.a}`);
      await expect(camino).toHaveAttribute("data-tramos", String(c.tramos));
      await expect(camino.locator(".senda-pastilla-marca")).toHaveCount(c.tramos);
      await expect(camino.locator("title")).toHaveText(`${formatTramos(c.tramos)} de marcha`);
    }
    // Sin selección, el panel lo pide y la cabecera no marca llegada.
    await expect(page.getByTestId("senda-mapa-detalle")).not.toHaveAttribute("data-parada", /./);
    await expect(page.getByTestId("reloj-tramos")).toHaveAttribute("data-llegada", "");
    // Tira de compañía: una tarjeta por unidad que abre su ficha.
    await abrirCompania(page);
    for (const u of run.compania)
      await expect(page.getByTestId(`senda-tarjeta-${u.key}`)).toContainText(u.nombre);
    await evidencia(page, "grafo-y-tira");
    const u = run.compania[0];
    if (!u) throw new Error("sin unidades");
    await abrirCompania(page); // EXP-CARTUCHO: la compañía, en su ventana
    await page.getByTestId(`senda-tarjeta-${u.key}`).click();
    await expect(page.getByTestId("senda-ficha")).toBeVisible();
    await expect(page.getByTestId("senda-ficha").locator(".senda-ficha")).toHaveAttribute(
      "data-unidad",
      u.key,
    );
    await evidencia(page, "ficha-desde-la-tira");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("senda-ficha")).toHaveCount(0);
    // Seleccionar una elegible marca su llegada en la cabecera y la resalta en el grafo.
    const l = llegadas[0];
    if (!l) throw new Error("sin llegadas");
    await elegirParada(page, l.paradaId);
    await expect(page.getByTestId(`senda-nodo-${l.paradaId}`)).toHaveAttribute(
      "data-elegida",
      "true",
    );
    await expect(page.getByTestId("reloj-tramos")).toHaveAttribute("data-llegada", String(l.reloj));
    await expect(page.getByTestId("senda-marchar")).toBeVisible();
    await evidencia(page, "parada-seleccionada");
  });

  test("TC-711 panel de una parada de combate: llegada, luz por unidad, plantilla, unidades por asalto y avisos", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = conRivalQue((r) => r.avisos.length > 0);
    const l = arrivals(ctx, run)[0];
    const rival = l?.rival;
    if (!l || !rival) throw new Error("sin rival");
    const config = effectiveConfig(ctx, run.ascension);
    await inyectar(page, run);
    await continuar(page);
    await elegirParada(page, l.paradaId);
    const detalle = page.getByTestId("senda-mapa-detalle");
    await expect(detalle).toHaveAttribute("data-tipo", "batalla");
    await expect(page.getByTestId(`senda-llegada-${l.paradaId}`)).toContainText(
      `Marcha de ${formatTramos(l.tramos)}`,
    );
    await expect(page.getByTestId(`senda-llegada-${l.paradaId}`)).toContainText(
      formatFranja(config, l.reloj).toLowerCase(),
    );
    // Efecto de la luz por unidad: los ajustes de `Llegada.ajustes`.
    for (const u of run.compania)
      await expect(page.getByTestId(`senda-ajustes-llegada-${u.key}`)).toHaveAttribute(
        "data-ajustes",
        String((l.ajustes[u.key] ?? []).length),
      );
    // Plantilla, asaltos con sus unidades (retrato y arquetipo) y avisos.
    await expect(page.getByTestId("senda-detalle-plantilla")).toHaveText(rival.name);
    await expect(page.getByTestId("senda-detalle-plantilla")).toHaveAttribute(
      "data-plantilla",
      rival.plantillaId,
    );
    await expect(page.getByTestId("senda-detalle-asaltos")).toHaveAttribute(
      "data-asaltos",
      String(rival.asaltos.length),
    );
    const cat = rivalCatalog(ctx);
    for (const [i, a] of rival.asaltos.entries()) {
      const fila = page.getByTestId(`senda-detalle-asaltos-${i + 1}`);
      await expect(fila).toHaveAttribute("data-unidades", String(a.units.length));
      await expect(fila).toContainText(`Asalto ${i + 1} · ${a.nombre}`);
      for (const [j, u] of a.units.entries()) {
        const r = page.getByTestId(`senda-detalle-asaltos-${i + 1}-${j}`);
        await expect(r).toHaveAttribute("data-unidad", u.unitId);
        await expect(r).toContainText(cat.units[u.unitId]?.name ?? u.unitId);
        await expect(r.locator('[data-bando="rival"]')).toHaveCount(1);
      }
    }
    await expect(page.getByTestId("senda-detalle-avisos")).toHaveAttribute(
      "data-avisos",
      rival.avisos.join(" "),
    );
    await evidencia(page, "panel-de-combate");
    // Un retrato rival abre su ficha (sin Experiencia ni historial).
    await page.getByTestId("senda-detalle-asaltos-1-0").getByRole("button").click();
    const ficha = page.getByTestId("senda-ficha");
    await expect(ficha.locator(".senda-ficha")).toHaveAttribute("data-bando", "rival");
    await expect(ficha.getByTestId("senda-ficha-exp")).toHaveCount(0);
    await expect(ficha.getByTestId("senda-ficha-historial")).toHaveCount(0);
    await evidencia(page, "ficha-de-un-rival");
  });

  test("TC-712 [alternativo] una parada no elegible se puede seleccionar y explica por qué, sin «Marchar»", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = nueva();
    const elegibles = new Set(arrivals(ctx, run).map((l) => l.paradaId));
    const lejana = Object.values(run.paradas).find(
      (p) => p.acto === 1 && p.etapa > 1 && !elegibles.has(p.id),
    );
    if (!lejana) throw new Error("sin parada lejana");
    await inyectar(page, run);
    await continuar(page);
    const nodo = page.getByTestId(`senda-nodo-${lejana.id}`);
    await expect(nodo).toHaveAttribute("data-estado", "futura");
    await expect(nodo.locator("title")).toContainText("Aún no se puede llegar");
    await elegirParada(page, lejana.id);
    await expect(page.getByTestId(`senda-parada-motivo-${lejana.id}`)).toContainText(
      "Aún no se puede llegar",
    );
    await expect(page.getByTestId(`senda-llegada-${lejana.id}`)).toHaveCount(0);
    await expect(page.getByTestId("senda-marchar")).toHaveCount(0);
    await expect(page.getByTestId("reloj-tramos")).toHaveAttribute("data-llegada", "");
    await evidencia(page, "parada-no-elegible-explicada");
    // Con el teclado: Tab llega a los nodos y Intro selecciona.
    await nodo.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("senda-mapa-detalle")).toHaveAttribute("data-parada", lejana.id);
    await evidencia(page, "seleccion-con-teclado");
  });
});
