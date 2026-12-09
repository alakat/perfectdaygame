// Ola 3.1, P-17 (reabre P-09): los estados alterados se ven jugando de verdad. Sin registro preparado con estados:
// el estado lo aplica el núcleo porque una unidad golpea con un arma que lo causa (Daga envenenadora del Asesino) o
// porque la IA rival lo hace. Se comprueba que el icono se VE (dentro de la pantalla y sin nada encima, sin desplazar
// la página: los E2E de P-09 pasaban a 1600×900 y con `hover`, que desplaza el elemento a la vista) en el tablero,
// en la cabecera del menú, en la ventana de la unidad y en la ficha, y que su popup dice efecto, valor y duración.
// A 1280×720 y 960×640.
import type { Page } from "@playwright/test";
import { escenario } from "./combate-fixtures";
import { chooseIntent, profileById } from "../../packages/ai/src/index";
import { step } from "../../packages/rules-core/src/index";
import { battleSetup } from "../../packages/senda/src/index";
import { aLaVista, CARGA, expect, listo, PANTALLAS, pulsarCasilla, rozar, test, V2 } from "./ola31";
import { inyectarBatalla, sendaCtx } from "./senda-fixtures";

const ASESINO = [3, 3] as const;
const PRESA = [4, 3] as const;

/** Batalla de La Senda con el Asesino activo junto al primer rival. Ningún estado aplicado. */
async function abrirSenda(page: Page): Promise<string> {
  const e = escenario();
  const as = e.id("unit.assassin");
  e.mover(as, [...ASESINO]).mover("B1", [...PRESA]);
  e.activarEn(as, 1).activarEn("B1", 40).activarEn("B2", 41);
  for (const id of Object.keys(e.state.units))
    if (id !== as && id.startsWith("A")) e.activarEn(id, 30);
  const l = e.listo();
  // Sin fixture de estado: nadie tiene estados al empezar.
  expect(Object.values(l.state.units).every((u) => u.states.length === 0)).toBe(true);
  await inyectarBatalla(page, l);
  await page.goto("/?modo=senda&ia=40");
  await page.getByTestId("senda-continuar").click();
  await listo(page);
  return as;
}

for (const v of PANTALLAS) {
  test.describe(`${v.width}×${v.height}`, () => {
    test.use({ viewport: v });

    test(`TC-1020 La Senda: tras envenenar de verdad a un rival, su estado se ve en el tablero, en la ventana de la unidad y en la ficha, con efecto, valor y duración (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      // Con las reglas v1 el golpe tiene tirada y aquí derriba al Acechador (a una unidad caída no se le aplica el
      // estado): el camino real con v1 lo cubre TC-1021 (la IA aplica «Trabado» y sí sobrevive).
      test.skip(!V2, "con v1 la daga derriba al objetivo: lo cubre TC-1021");
      test.setTimeout(150_000);
      await abrirSenda(page);
      await expect(page.locator('[data-testid="cc-estados"]')).toHaveCount(0);
      // Golpe real con la Daga envenenadora: el núcleo aplica «Envenenado» al Acechador (B1).
      await page.getByTestId("accion-weapon.poisoned_knife").click();
      await pulsarCasilla(page, [...PRESA]);
      await expect(
        page.getByTestId("registro-linea").filter({ hasText: "Acechador sufre Envenenado" }),
      ).toHaveCount(1, CARGA);
      await listo(page);
      // Se suelta el arma (el bocadillo del pronóstico no debe tapar nada) y el ratón se va a una esquina.
      await page.getByTestId("accion-weapon.poisoned_knife").click();
      await page.mouse.move(2, 2);
      // Tablero: el icono junto a la mini, a la vista.
      const icono = page.locator(
        '[data-testid="cc-estados"][data-unidad="B1"] [data-testid="estado-icono"][data-estado="state.poisoned"]',
      );
      await expect(icono).toHaveCount(1);
      await aLaVista(icono);
      await evidencia(page, "tablero");
      // Su popup: efecto con su valor, duración y próximo efecto.
      await rozar(page, icono);
      const tip = page.getByTestId("ayuda").filter({ hasText: "Envenenado" });
      await expect(tip).toBeVisible();
      await expect(tip).toContainText("Pierde el 10 % de su vida máxima cada 10 UT");
      await expect(tip).toContainText(/Quedan \d+ UT \(hasta la UT \d+\)/);
      await expect(tip).toContainText(/Próximo efecto en \d+ UT/);
      await aLaVista(tip);
      await evidencia(page, "tablero-popup");
      // Ventana de la unidad: al pulsar al rival (queda fijado), sus estados con nombre y UT, a la vista sin
      // desplazar nada.
      await pulsarCasilla(page, [...PRESA]);
      const ventana = page.getByTestId("pu-estados");
      await expect(ventana).toContainText(/Envenenado \d+ UT/);
      await aLaVista(ventana);
      await rozar(page, ventana.getByTestId("estado-icono").first());
      await expect(
        page.getByTestId("ayuda").filter({ hasText: "Pierde el 10 % de su vida máxima" }),
      ).toBeVisible();
      await evidencia(page, "ventana-popup");
      // Ficha completa del rival (la de La Senda): los estados de la batalla, escritos en claro.
      await page.locator(".cc-unidad").getByTestId("accion-ficha-completa").click();
      const ficha = page.getByTestId("senda-ficha");
      await expect(ficha).toBeVisible();
      const lista = ficha.getByTestId("estados-lista");
      await expect(lista).toHaveAttribute("data-estados", "state.poisoned");
      await expect(lista).toContainText("Envenenado");
      await expect(lista).toContainText("Pierde el 10 % de su vida máxima cada 10 UT");
      await expect(lista).toContainText(/Quedan \d+ UT/);
      await evidencia(page, "ficha");
    });

    test(`TC-1021 La Senda: cuando la IA rival traba de verdad a una unidad, «Trabado» sale junto a su mini, en la cabecera del menú, en la ventana y en su ficha (${v.width}×${v.height})`, async ({
      page,
      evidencia,
    }) => {
      test.setTimeout(150_000);
      // El Hostigador (B2) actúa primero junto al Goliath, que actúa después. El núcleo y el perfil de la IA dicen
      // que golpeará con el Látigo, que aplica «Trabado» (se comprueba antes con `chooseIntent` y `step`).
      const e = escenario();
      const goliath = e.id("unit.goliath");
      e.mover(goliath, [...ASESINO])
        .mover("B2", [...PRESA])
        .mover("B1", [12, 9]);
      e.mover(e.id("unit.assassin"), [0, 0]).mover(e.id("unit.mage"), [1, 0]);
      e.activarEn("B2", 1).activarEn(goliath, 2).activarEn("B1", 50);
      e.activarEn(e.id("unit.assassin"), 40).activarEn(e.id("unit.mage"), 41);
      const l = e.listo();
      expect(Object.values(l.state.units).every((u) => u.states.length === 0)).toBe(true);
      const perfil = profileById(battleSetup(sendaCtx(), l.run).rival.profileId).evaluators;
      const r = step(l.state, chooseIntent(l.state, e.catalog, perfil), e.catalog);
      expect(
        r.ok && r.events.some((x) => x.type === "StateApplied" && x.targetId === goliath),
      ).toBe(true);
      await inyectarBatalla(page, l);
      await page.goto("/?modo=senda&ia=40");
      await page.getByTestId("senda-continuar").click();
      await listo(page);
      await expect(page.getByTestId("unidad-activa")).toHaveAttribute("data-unidad", goliath);
      await page.mouse.move(2, 2);
      // Tablero.
      const icono = page.locator(
        `[data-testid="cc-estados"][data-unidad="${goliath}"] [data-testid="estado-icono"][data-estado="state.senda_trabado"]`,
      );
      await expect(icono).toHaveCount(1);
      await aLaVista(icono);
      // Cabecera del menú (la activa) y ventana de la unidad (la activa, sin señalar nada).
      const cab = page
        .getByTestId("unidad-activa")
        .locator('[data-testid="estado-icono"][data-estado="state.senda_trabado"]');
      await aLaVista(cab);
      const ventana = page.getByTestId("pu-estados");
      await expect(ventana).toContainText(/Trabado \d+ UT/);
      await aLaVista(ventana);
      await evidencia(page, "trabado-tablero-cabecera-ventana");
      await rozar(page, cab);
      const tip = page.getByTestId("ayuda").filter({ hasText: "Trabado" });
      await expect(tip).toBeVisible();
      await expect(tip).toContainText("Movimiento (MOV) −2");
      await expect(tip).toContainText(/Quedan \d+ UT \(hasta la UT \d+\)/);
      await aLaVista(tip);
      await evidencia(page, "trabado-popup");
      // Ficha de la compañía abierta desde la batalla.
      await page.mouse.move(2, 2);
      await page.locator(".cc-unidad").getByTestId("accion-ficha-completa").click();
      const lista = page.getByTestId("senda-ficha").getByTestId("estados-lista");
      await expect(lista).toHaveAttribute("data-estados", "state.senda_trabado");
      await expect(lista).toContainText("Movimiento (MOV) −2");
      await evidencia(page, "trabado-ficha");
    });
  });
}
