// Ola 3.1, P-14 (DEC-102 propuesta): la línea de tiempo como cola de turnos que se lee de un vistazo. Batallas de
// La Senda en una situación exacta (combate-fixtures.ts): al empezar, con un ataque preparado, con la intención de
// un rival y con una acción señalada (la sombra del borrador, DEC-048/053). A 1280×720 y 960×640: filas grandes con
// sprite, nombre, «en N UT» y vida; la activa destacada; aliado/rival por color; intención con el mismo texto que la
// pastilla del tablero; todo a la vista sin desplazar y sin tapar el tablero; se puede plegar y se recuerda.
// PD_COLA_ANTES=1: solo captura (para el «antes» con la regla anterior; sin comprobaciones de la cola nueva).
import type { Page } from "@playwright/test";
import { escenario, type Escenario } from "./combate-fixtures";
import { aLaVista, CARGA, expect, listo, PANTALLAS, rozar, senalar, test } from "./ola31";
import { inyectarBatalla } from "./senda-fixtures";

const ANTES = process.env.PD_COLA_ANTES === "1";
const cola = (page: Page) => page.getByTestId("pila");

async function abrir(page: Page, e: Escenario): Promise<void> {
  await inyectarBatalla(page, e.listo());
  await page.goto("/?modo=senda&anim=0&ia=40");
  await page.getByTestId("senda-continuar").click();
  await listo(page);
  await page.mouse.move(2, 2);
}

/** La cola cabe en su columna, no pisa el tablero y la fila activa se ve entera. */
async function cabe(page: Page): Promise<void> {
  const c = await cola(page).boundingBox();
  const v = page.viewportSize();
  if (!c || !v) throw new Error("sin cola");
  expect(c.x + c.width).toBeLessThanOrEqual(v.width);
  expect(c.y + c.height).toBeLessThanOrEqual(v.height);
  const escena = await page.locator(".cc-escena").first().boundingBox();
  if (escena) expect(c.x).toBeGreaterThanOrEqual(escena.x + escena.width - 1);
  await aLaVista(page.getByTestId("pila-activa"));
}

for (const v of PANTALLAS) {
  test.describe(`${v.width}×${v.height}`, () => {
    test.use({ viewport: v });

    test(`TC-1025 al empezar: una fila por turno, numerada, con sprite, nombre, «en N UT» y vida; la activa, grande y dorada; aliado y rival por color (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      await abrir(page, escenario());
      await evidencia(page, ANTES ? "antes-inicio" : "inicio");
      if (ANTES) return;
      await cabe(page);
      const activa = page.getByTestId("pila-activa");
      await expect(activa).toHaveAttribute("data-orden", "1");
      await expect(activa).toContainText("AHORA");
      await expect(activa.locator(".tl-pv-cifra")).toHaveText(/^\d+\/\d+$/);
      const h = (await activa.boundingBox())?.height ?? 0;
      expect(h).toBeGreaterThanOrEqual(48);
      const sprite = await activa.locator(".tl-sprite").boundingBox();
      expect(sprite?.width ?? 0).toBeGreaterThanOrEqual(36);
      // Filas en orden 1..n, cada una con «en N UT» coherente con su data-rel.
      const filas = page.locator('[data-testid="pila-entrada"][data-tipo="activacion"]');
      expect(await filas.count()).toBeGreaterThan(0);
      for (const f of await filas.all()) {
        const rel = Number(await f.getAttribute("data-rel"));
        await expect(f.getByTestId("tl-cuando")).toHaveText(rel === 0 ? "ahora" : `en ${rel} UT`);
        expect((await f.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(40);
      }
      // Aliado y rival se distinguen por color (borde izquierdo).
      const borde = async (sel: string) =>
        page
          .locator(sel)
          .first()
          .evaluate((el) => getComputedStyle(el).borderLeftColor);
      expect(await borde(".tl-fila--compania")).not.toBe(await borde(".tl-fila--rival"));
      // Señalar una fila señala su unidad en el tablero.
      const rival = page.locator(".tl-fila--rival").first();
      const id = (await rival.getAttribute("data-unidad")) ?? "";
      await rozar(page, rival);
      await expect(page.getByTestId("tablero")).toHaveAttribute("data-hover", id);
      await evidencia(page, "inicio-senalada");
    });

    test(`TC-1026 un ataque preparado dice «Golpe preparado → objetivo», con su barra de carga e «impacta en N UT» (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      const e = escenario();
      const goliath = e.id("unit.goliath");
      e.preparar(goliath, "B1", "weapon.axe", e.state.time + 12);
      await abrir(page, e);
      await evidencia(page, ANTES ? "antes-preparado" : "preparado");
      if (ANTES) return;
      await cabe(page);
      const fila = page.locator('[data-testid="pila-entrada"][data-tipo="ataque-preparado"]');
      await expect(fila).toHaveCount(1);
      await expect(fila).toContainText("Golpe preparado →");
      // Con muchos turnos (960×640) la lista hace scroll: la fila se trae a la vista dentro de ella.
      await fila.scrollIntoViewIfNeeded();
      await aLaVista(fila);
      const banda = fila.getByTestId("tl-banda");
      await expect(banda).toHaveAttribute("data-objetivo", "B1");
      const ut = Number(await fila.getAttribute("data-ut"));
      const ahora = Number(await cola(page).getAttribute("data-ahora"));
      await expect(banda).toContainText(`impacta en ${ut - ahora} UT`);
    });

    test(`TC-1027 la intención del rival se lee en su fila con el mismo texto que su pastilla del tablero (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      // La misma escena que TC-1014 (ola 3): el Asesino aislado con dos rivales a su alcance.
      const e = escenario();
      const [mago, asesino, goliath] = [
        e.id("unit.mage"),
        e.id("unit.assassin"),
        e.id("unit.goliath"),
      ];
      e.mover(mago, [0, 0]).mover(goliath, [1, 0]).mover(asesino, [5, 4]);
      e.mover("B1", [8, 4]).mover("B2", [8, 6]);
      e.activarEn(asesino, 1).activarEn("B1", 2).activarEn("B2", 3);
      e.activarEn(mago, 30).activarEn(goliath, 31);
      await abrir(page, e);
      await evidencia(page, ANTES ? "antes-intencion" : "intencion");
      if (ANTES) return;
      await cabe(page);
      const chips = page.getByTestId("tl-intencion");
      await expect(chips.first()).toBeVisible(CARGA);
      for (const c of await chips.all()) {
        const u = (await c.getAttribute("data-unidad")) ?? "";
        const pastilla = page.locator(`[data-testid="cc-intencion"][data-unidad="${u}"]`);
        if ((await pastilla.count()) === 0) continue;
        const t = ((await pastilla.locator(".cc-intencion-texto").textContent()) ?? "").trim();
        expect(t).toMatch(/^→ /);
        await expect(c).toContainText(t);
        await aLaVista(c);
      }
    });

    test(`TC-1028 al señalar una acción, una fila discontinua «Tu acción te pondrá aquí» en su puesto; desaparece al soltarla (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(120_000);
      await abrir(page, escenario());
      // En pantallas bajas el menú hace scroll (P-17): se lleva «Esperar» a la vista dentro del menú.
      await page.getByTestId("accion-esperar").scrollIntoViewIfNeeded();
      await rozar(page, page.getByTestId("accion-esperar"));
      await expect(page.getByTestId("pila-fantasma")).toHaveCount(1);
      await evidencia(page, ANTES ? "antes-borrador" : "borrador");
      if (ANTES) return;
      const sombra = page.getByTestId("pila-fantasma");
      await expect(sombra).toContainText("Tu acción te pondrá aquí");
      await expect(sombra).toContainText(/puesto \d+ de \d+/);
      expect(await sombra.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("dashed");
      await aLaVista(sombra);
      // Va justo antes de la primera fila cuya UT es mayor que la suya (o al final).
      const rel = Number(await sombra.getAttribute("data-rel"));
      const despues = await page.locator(".tl-lista > li").evaluateAll((lis, r) => {
        const k = lis.findIndex((li) => li.querySelector('[data-testid="pila-fantasma"]'));
        const sig = lis
          .slice(k + 1)
          .map((li) => li.querySelector("[data-rel]")?.getAttribute("data-rel"))
          .find((x) => x !== null && x !== undefined);
        const ant = lis
          .slice(0, k)
          .map((li) => li.querySelector("[data-rel]")?.getAttribute("data-rel"))
          .filter((x) => x !== null && x !== undefined)
          .at(-1);
        return { sig: sig === undefined ? null : Number(sig), ant: Number(ant), r };
      }, rel);
      expect(despues.ant).toBeLessThanOrEqual(rel);
      if (despues.sig !== null) expect(despues.sig).toBeGreaterThanOrEqual(rel);
      await page.mouse.move(2, 2);
      await expect(page.getByTestId("pila-fantasma")).toHaveCount(0);
    });

    test(`TC-1029 [alternativo] la cola se pliega a una tira de sprites que deja más tablero y se recuerda al volver (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.skip(ANTES, "solo con la cola nueva");
      test.setTimeout(120_000);
      await abrir(page, escenario());
      const ancho = (await cola(page).boundingBox())?.width ?? 0;
      await page.getByTestId("tl-plegar").click();
      await expect(cola(page)).toHaveAttribute("data-plegada", "true");
      const plegada = (await cola(page).boundingBox())?.width ?? 0;
      expect(plegada).toBeLessThan(ancho * 0.5);
      await aLaVista(page.getByTestId("pila-activa"));
      await evidencia(page, "plegada");
      await page.reload();
      await page.getByTestId("senda-continuar").click();
      await listo(page);
      await expect(cola(page)).toHaveAttribute("data-plegada", "true");
      await page.getByTestId("tl-plegar").click();
      await expect(cola(page)).toHaveAttribute("data-plegada", "false");
      await senalar(page, [0, 0]);
    });
  });
}
