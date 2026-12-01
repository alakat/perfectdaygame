// La Senda v2, carril C (R3, C3-02): cada pantalla a 1 440 y a 1 200 px (ESP-011 §5: por debajo de 1 200 los paneles
// pasan debajo) sin desplazamiento horizontal y con la cabecera entera, y los estados «vacío y error» de cada
// apartado de ESP-011 §5 a 1 200 px. Una captura por pantalla y ancho.
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import {
  CLAVE_SENDA,
  RAPIDO,
  cronicaCompleta,
  cronicaConVistas,
  enAscenso,
  enBotin,
  enMalEncuentro,
  enParada,
  inyectar,
  inyectarCronica,
  nueva,
  plazoVencido,
  reemplazar,
  sinDesplazamientoHorizontal,
  victoriaSegura,
} from "./senda-fixtures";
import type { RunState } from "../../packages/senda/src/index";
import { abrirCompania } from "./cartucho-b";

const ANCHOS = [1440, 1200] as const;

/** Lo que se sale de su caja horizontalmente: el documento, la cabecera y la pantalla en curso. */
async function cabeTodo(page: Page): Promise<void> {
  expect(await sinDesplazamientoHorizontal(page)).toBe(true);
  const desbordes = await page.evaluate(() =>
    [
      document.querySelector("[data-testid='senda-cabecera']"),
      document.querySelector("[data-testid='senda-juego'] > main"),
      document.querySelector("main.senda-inicio, main.senda-companias"),
    ]
      .filter((el): el is Element => el !== null)
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.getAttribute("data-testid") ?? el.className),
  );
  expect(desbordes).toEqual([]);
}

/** Los hijos directos de la cabecera no se pisan: ninguna caja corta a otra. */
async function cabeceraSinSolapes(page: Page): Promise<void> {
  const solapes = await page.evaluate(() => {
    const cab = document.querySelector("[data-testid='senda-cabecera']");
    if (!cab) return [];
    const cajas = [...cab.children].map((c) => ({
      id: c.getAttribute("data-testid") ?? c.className,
      r: c.getBoundingClientRect(),
    }));
    const out: string[] = [];
    for (let i = 0; i < cajas.length; i++)
      for (let j = i + 1; j < cajas.length; j++) {
        const a = cajas[i]?.r;
        const b = cajas[j]?.r;
        if (!a || !b || a.width === 0 || b.width === 0) continue;
        const corta =
          a.left < b.right - 1 &&
          b.left < a.right - 1 &&
          a.top < b.bottom - 1 &&
          b.top < a.bottom - 1;
        if (corta) out.push(`${cajas[i]?.id} × ${cajas[j]?.id}`);
      }
    return out;
  });
  expect(solapes).toEqual([]);
}

/** Pantallas de la senda en juego: nombre, guardado y lo que debe verse. */
const PANTALLAS: readonly { nombre: string; run: () => RunState; testid: string }[] = [
  { nombre: "mapa", run: () => nueva(), testid: "senda-mapa" },
  { nombre: "previa", run: () => victoriaSegura(), testid: "senda-despliegue" },
  { nombre: "botin", run: () => enBotin(), testid: "senda-botin" },
  { nombre: "ascenso", run: () => enAscenso(), testid: "senda-ascenso" },
  { nombre: "mercado", run: () => enParada("mercado"), testid: "senda-mercado" },
  { nombre: "campamento", run: () => enParada("campamento"), testid: "senda-campamento" },
  { nombre: "encrucijada", run: () => enParada("encrucijada"), testid: "senda-encrucijada" },
  { nombre: "mal-encuentro", run: () => enMalEncuentro("marcha"), testid: "senda-mal-encuentro" },
];

test.describe("La Senda v2: ancho y estados", () => {
  test("TC-784 a 1 440 y a 1 200 px ninguna pantalla se desborda y la cabecera cabe sin solaparse", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: 900 });
      // Inicio y elección de compañía.
      await inyectarCronica(page, cronicaCompleta());
      await page.goto(`/?modo=senda&semilla=20261119&${RAPIDO}`);
      await expect(page.getByTestId("senda-inicio")).toBeVisible();
      await cabeTodo(page);
      await evidencia(page, `inicio-${ancho}`);
      await page.getByTestId("senda-nueva").click();
      await expect(page.getByTestId("senda-companias")).toBeVisible();
      await cabeTodo(page);
      await evidencia(page, `companias-${ancho}`);

      for (const p of PANTALLAS) {
        await page.evaluate((k) => window.localStorage.removeItem(k), CLAVE_SENDA);
        await reemplazar(page, p.run());
        await page.goto(`/?modo=senda&${RAPIDO}`);
        await page.getByTestId("senda-continuar").click();
        await expect(page.getByTestId(p.testid)).toBeVisible();
        await cabeTodo(page);
        await cabeceraSinSolapes(page);
        await evidencia(page, `${p.nombre}-${ancho}`);
      }

      // Descanso (desde el mapa), ficha e inventario.
      await reemplazar(page, nueva());
      await page.goto(`/?modo=senda&${RAPIDO}`);
      await page.getByTestId("senda-continuar").click();
      await page.getByTestId("senda-descansar").click();
      await expect(page.getByTestId("senda-descansar-pantalla")).toBeVisible();
      await cabeTodo(page);
      await evidencia(page, `descanso-${ancho}`);
      await page.getByTestId("senda-descansar-volver").click();
      await abrirCompania(page); // EXP-CARTUCHO: la compañía, en su ventana
      await page.getByTestId("senda-tarjeta-u1").click();
      await expect(page.getByTestId("senda-ficha")).toBeVisible();
      expect(await sinDesplazamientoHorizontal(page)).toBe(true);
      await evidencia(page, `ficha-${ancho}`);
      await page.keyboard.press("Escape");
      await page.getByTestId("senda-abrir-inventario").click();
      await expect(page.getByTestId("senda-inventario")).toBeVisible();
      expect(await sinDesplazamientoHorizontal(page)).toBe(true);
      await evidencia(page, `inventario-${ancho}`);
      await page.keyboard.press("Escape");

      // Combate: la cabecera compacta sobre el tablero.
      await reemplazar(page, victoriaSegura());
      await page.goto(`/?modo=senda&${RAPIDO}`);
      await page.getByTestId("senda-continuar").click();
      await page.getByTestId("senda-desplegar").click();
      await expect(page.getByTestId("senda-batalla")).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId("turno")).toBeVisible({ timeout: 30_000 });
      expect(await sinDesplazamientoHorizontal(page)).toBe(true);
      await evidencia(page, `combate-${ancho}`);

      // Fin (abandonando) y crónica.
      await page.evaluate(() => window.localStorage.removeItem("perfectday.senda.batalla.v2"));
      await reemplazar(page, nueva());
      await page.goto(`/?modo=senda&${RAPIDO}`);
      await page.getByTestId("senda-continuar").click();
      await page.getByTestId("senda-abandonar").click();
      await page.getByTestId("senda-abandonar-confirmar").click();
      await expect(page.getByTestId("senda-fin")).toBeVisible();
      await cabeTodo(page);
      await evidencia(page, `fin-${ancho}`);
      await page.getByTestId("senda-otra").click();
      await expect(page.getByTestId("senda-cronica")).toBeVisible();
      await cabeTodo(page);
      await evidencia(page, `cronica-${ancho}`);
      await page.evaluate(() => window.localStorage.clear());
    }
  });

  test("TC-785 [alternativo] estados vacíos y de error a 1 200 px: sin reliquias, plazo vencido, inventario sin descubrir, botín y cesta vacíos, despliegue sin unidades, guardado inválido y crónica vacía", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1200, height: 900 });
    // Cabecera sin reliquias y con el plazo vencido; inventario sin ninguna descubierta.
    await inyectar(page, plazoVencido(nueva()), { cronica: cronicaConVistas([]) });
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-reliquias-vacia")).toHaveText("Sin reliquias");
    await expect(page.getByTestId("senda-plazo")).toHaveAttribute("data-vencido", "true");
    await expect(page.getByTestId("senda-plazo")).toContainText("Plazo vencido");
    await cabeTodo(page);
    await cabeceraSinSolapes(page);
    await evidencia(page, "cabecera-sin-reliquias-y-plazo-vencido");
    await page.getByTestId("senda-abrir-inventario").click();
    await expect(page.getByTestId("senda-reliquia-detalle-vacio")).toContainText(
      "Aún no has descubierto ninguna",
    );
    await evidencia(page, "inventario-sin-descubrir");
    await page.keyboard.press("Escape");
    // Ficha sin enseñanzas: el hueco vacío con su texto.
    await abrirCompania(page); // EXP-CARTUCHO: la compañía, en su ventana
    await page.getByTestId("senda-tarjeta-u1").click();
    await expect(page.getByTestId("senda-ficha-sin-ensenanzas")).toBeVisible();
    await evidencia(page, "ficha-sin-ensenanzas");
    await page.keyboard.press("Escape");

    // Botín sin carta elegida: no hay «Continuar» y lo dice.
    await reemplazar(page, enBotin());
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-botin-sin-eleccion")).toBeVisible();
    await expect(page.getByTestId("senda-botin-continuar")).toHaveCount(0);
    await cabeTodo(page);
    await evidencia(page, "botin-sin-eleccion");

    // Mercado sin cesta (EXP-CARTUCHO, DEC-088): ni cesta ni botón de pago.
    await reemplazar(page, enParada("mercado"));
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-mercado")).toBeVisible();
    await expect(page.getByTestId("senda-cesta")).toHaveCount(0);
    await cabeTodo(page);
    await evidencia(page, "mercado-sin-cesta");

    // Despliegue sin ninguna unidad elegida: el botón de empezar, apagado con su motivo.
    const previa = victoriaSegura();
    await reemplazar(page, previa);
    await page.reload();
    await page.getByTestId("senda-continuar").click();
    for (const u of previa.compania) await page.getByTestId(`senda-desplegar-${u.key}`).uncheck();
    await expect(page.getByTestId("senda-desplegar")).toBeDisabled();
    await expect(page.getByTestId("senda-desplegar-motivo")).toBeVisible();
    await cabeTodo(page);
    await evidencia(page, "despliegue-sin-unidades");

    // Guardado inválido y crónica vacía en el inicio.
    await page.evaluate((k) => window.localStorage.setItem(k, "{basura"), CLAVE_SENDA);
    await page.evaluate(() => window.localStorage.removeItem("perfectday.senda.cronica.v1"));
    await page.reload();
    await expect(page.getByTestId("senda-guardado-invalido")).toBeVisible();
    await expect(page.getByTestId("senda-cronica-vacia")).toBeVisible();
    await cabeTodo(page);
    await evidencia(page, "guardado-invalido-y-cronica-vacia");
  });
});
