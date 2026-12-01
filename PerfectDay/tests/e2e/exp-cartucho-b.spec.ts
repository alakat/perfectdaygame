// EXPERIMENTO EXP-CARTUCHO, carril B (rama perfectday/exp-cartucho-b; DEC-086, DEC-087, DEC-088): mapa de la
// senda, plazas y despliegue, mercado sin cesta y descanso con la dirección «Cartucho isométrico». Captura cada
// pantalla (con una compra en el mercado y el despliegue con una unidad seleccionada) y comprueba de paso las
// piezas nuevas. Evidencias en tests/evidence/<fecha>/EXP-CARTUCHO/ con prefijo «b-».
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FECHA } from "./evidence";
import {
  continuar,
  conPlazas,
  conPrimeraParada,
  enParada,
  inyectar,
  leerGuardado,
  marchar,
  nueva,
} from "./senda-fixtures";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = join(ROOT, "tests/evidence", FECHA, "EXP-CARTUCHO");

async function foto(page: Page, nombre: string): Promise<void> {
  mkdirSync(DIR, { recursive: true });
  await page.mouse.move(2, 2);
  await page.screenshot({ path: join(DIR, `b-${nombre}.png`) });
}

test.use({ viewport: { width: 1600, height: 900 } });

test("EXP-CARTUCHO-B mapa de la senda: grafo sobre relieve, ventana de la parada y compañía", async ({
  page,
}) => {
  await inyectar(page, conPlazas(nueva(), 3));
  await continuar(page);
  await expect(page.getByTestId("senda-mapa")).toBeVisible();
  await foto(page, "01-mapa");
  const elegible = page.locator('[data-testid^="senda-nodo-"][data-estado="elegible"]').first();
  await elegible.click();
  await expect(page.getByTestId("senda-marchar")).toBeVisible();
  await foto(page, "02-mapa-parada");
  const comp = page.getByTestId("senda-compania-abrir");
  if (await comp.count()) {
    await comp.click();
    await foto(page, "03-mapa-compania");
  }
});

test("EXP-CARTUCHO-B plazas y despliegue: tablero isométrico, plazas y reserva", async ({
  page,
}) => {
  await inyectar(page, conPlazas(marchar(conPrimeraParada("batalla", nueva())), 3));
  await continuar(page);
  await expect(page.getByTestId("senda-despliegue")).toBeVisible();
  await foto(page, "04-despliegue");
  const pieza = page.locator('[data-testid^="senda-colocar-"]').last();
  if (await pieza.count()) {
    await pieza.click();
    await foto(page, "05-despliegue-seleccion");
  }
});

test("EXP-CARTUCHO-B mercado sin cesta: comprar un artículo cobra y entrega al momento", async ({
  page,
}) => {
  const run = enParada("mercado", nueva());
  await inyectar(page, { ...run, provisiones: Math.max(run.provisiones, 200) });
  await continuar(page);
  await expect(page.getByTestId("senda-mercado")).toBeVisible();
  await foto(page, "06-mercado");
  const antes = (await leerGuardado(page)).provisiones;
  const boton = page.locator('[data-testid^="senda-comprar-"]:not([disabled])').first();
  await boton.click();
  const eleccion = page.locator('[data-testid^="senda-comprar-"][data-testid$="-elegir"] button');
  if (await eleccion.count()) await eleccion.first().click();
  await expect.poll(async () => (await leerGuardado(page)).provisiones).toBeLessThan(antes);
  await foto(page, "07-mercado-comprado");
});

test("EXP-CARTUCHO-B descanso: hoguera con la compañía y tres opciones", async ({ page }) => {
  await inyectar(page, nueva());
  await continuar(page);
  await page.getByTestId("senda-descansar").click();
  await expect(page.getByTestId("senda-descansar-pantalla")).toBeVisible();
  await foto(page, "08-descanso-mapa");
});

test("EXP-CARTUCHO-B campamento: hoguera, descansos, plaza y recluta", async ({ page }) => {
  const run = enParada("campamento", nueva());
  await inyectar(page, { ...run, provisiones: Math.max(run.provisiones, 150) });
  await continuar(page);
  await expect(page.getByTestId("senda-campamento")).toBeVisible();
  await foto(page, "09-campamento");
});
