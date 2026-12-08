// H3 contra el servidor REAL (carril S) con el proveedor de identidad falso (PD_AUTH_FAKE=1, solo test, DEC-017):
// cuentas → lobby → preparación por fases → partida de F2 (TC-141, TC-146) y partida contra la IA (TC-162).
import type { Browser, Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { iaPorMi } from "./ajustes";
import { abrirEnLinea } from "./portada";

test.describe.configure({ mode: "serial" });

const URL = "/?anim=0&ia=50";

async function entrar(browser: Browser, alias: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(URL);
  await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
  await page.getByTestId("login-fake-nombre").fill(alias);
  await page.getByTestId("login-fake").click();
  const confirmar = page.getByTestId("alias-confirmar");
  await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
  if (await confirmar.isVisible()) {
    await page.getByTestId("alias-texto").fill(alias);
    await confirmar.click();
  }
  await page.getByTestId("entrar-lobby").click();
  await expect(page.getByTestId("lobby")).toBeVisible();
  return page;
}

const hastaFase = (page: Page, f: string, timeout = 15_000) =>
  expect(page.getByTestId("sala")).toHaveAttribute("data-fase", f, { timeout });

async function ejercito(page: Page) {
  await page.getByTestId("rango-nuevo").selectOption("1");
  await page.getByTestId("anadir-unit.soldier").click();
  await page.getByTestId("anadir-unit.archer").click();
  await page.getByTestId("enviar-ejercito").click();
}

/** Ana crea sala privada, Bruno entra por código y ambos llegan a la partida. */
async function partidaPreparada(
  browser: Browser,
  evidencia?: (p: Page, s: string) => Promise<void>,
) {
  const ana = await entrar(browser, "Ana");
  await ana.getByTestId("crear-privada").check();
  await ana.getByTestId("crear-partida").click();
  await hastaFase(ana, "LOBBY");
  const code = ((await ana.getByTestId("codigo-partida").textContent()) ?? "").trim();
  expect(code).not.toBe("");
  const bruno = await entrar(browser, "Bruno");
  await bruno.getByTestId("codigo-sala").fill(code);
  await bruno.getByTestId("unirse-codigo").click();
  await hastaFase(bruno, "INVITADO");
  if (evidencia) await evidencia(bruno, "invitacion-bruno");
  await bruno.getByTestId("aceptar").click();
  await hastaFase(ana, "EJERCITOS");
  await ejercito(ana);
  await ejercito(bruno);
  await hastaFase(ana, "MAPA");
  if (evidencia) await evidencia(ana, "eleccion-mapa-ana");
  await ana.getByTestId("mapa-map.original_10x10").click();
  await hastaFase(ana, "DESPLIEGUE");
  await ana.getByTestId("despliegue-auto").first().click();
  await bruno.getByTestId("despliegue-auto").first().click();
  await hastaFase(ana, "LISTOS");
  await ana.getByTestId("listo").click();
  await bruno.getByTestId("listo").click();
  await expect(ana.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  await expect(bruno.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  return { ana, bruno };
}

const autoplay = async (p: Page) => {
  await iaPorMi(p);
};

test("TC-141 [servidor real, OAuth falso] dos navegadores: cuentas, lobby, preparación y partida 1v1 completa", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(240_000);
  const { ana, bruno } = await partidaPreparada(browser, evidencia);
  await evidencia(ana, "inicio-partida-ana");
  await evidencia(bruno, "inicio-partida-bruno");
  // Progreso = el registro de combate crece (el reloj puede seguir en UT 9: todas las unidades se activan a la
  // vez al empezar y una partida corta puede terminar sin que cambie).
  const lineas = await ana.getByTestId("registro-linea").count();
  await autoplay(ana);
  await autoplay(bruno);
  await expect
    .poll(() => ana.getByTestId("registro-linea").count(), { timeout: 30_000 })
    .toBeGreaterThan(lineas);
  await evidencia(ana, "combate-ana");
  await expect(ana.getByTestId("fin-partida")).toBeVisible({ timeout: 180_000 });
  await expect(bruno.getByTestId("fin-partida")).toBeVisible({ timeout: 30_000 });
  await expect(bruno.getByTestId("ganador")).toHaveText(
    (await ana.getByTestId("ganador").textContent()) ?? "",
  );
  await evidencia(ana, "fin-ana");
  await evidencia(bruno, "fin-bruno");
  await ana.context().close();
  await bruno.context().close();
});

test("TC-146 [servidor real, OAuth falso] un jugador sale a mitad de partida y vuelve al estado exacto", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(240_000);
  const { ana, bruno } = await partidaPreparada(browser);
  // Solo juega la IA de Ana: la partida avanza y se detiene en el turno de Bruno, así que no puede
  // terminar mientras Bruno está fuera (estado estable para comparar).
  await autoplay(ana);
  await expect(bruno.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", {
    timeout: 30_000,
  });
  await iaPorMi(ana, false);
  const relojAntes = await ana.getByTestId("reloj").textContent();
  const registroAntes = await bruno.getByTestId("registro-linea").count();
  await evidencia(bruno, "antes-de-salir");
  await bruno.goto("about:blank");
  await expect(ana.getByTestId("rival-desconectado")).toBeVisible({ timeout: 15_000 });
  await evidencia(ana, "durante-desconexion-ana");
  await bruno.goto(URL);
  await expect(bruno.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  await expect(bruno.getByTestId("reloj")).toHaveText(relojAntes ?? "", { timeout: 10_000 });
  await expect(bruno.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true");
  await expect(bruno.getByTestId("registro-linea")).toHaveCount(registroAntes);
  await expect(ana.getByTestId("rival-desconectado")).toHaveCount(0, { timeout: 10_000 });
  await evidencia(bruno, "despues-de-volver");
  await autoplay(ana);
  await autoplay(bruno);
  await expect(ana.getByTestId("fin-partida")).toBeVisible({ timeout: 180_000 });
  await expect(bruno.getByTestId("fin-partida")).toBeVisible({ timeout: 30_000 });
  await evidencia(bruno, "fin-tras-volver");
  await ana.context().close();
  await bruno.context().close();
});

test("TC-162 [servidor real, OAuth falso] partida contra la IA del servidor de principio a fin", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(240_000);
  const ana = await entrar(browser, "Carla");
  await ana.getByTestId("crear-ia").check();
  await ana.getByTestId("crear-partida").click();
  await hastaFase(ana, "EJERCITOS");
  await ejercito(ana);
  await hastaFase(ana, "MAPA");
  await ana.getByTestId("mapa-map.vado_12x9").click();
  await hastaFase(ana, "DESPLIEGUE");
  await ana.getByTestId("despliegue-auto").first().click();
  await hastaFase(ana, "LISTOS");
  await ana.getByTestId("listo").click();
  await expect(ana.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  await evidencia(ana, "inicio-contra-ia");
  await autoplay(ana);
  await expect(ana.getByTestId("fin-partida")).toBeVisible({ timeout: 180_000 });
  await evidencia(ana, "fin-contra-ia");
  await ana.context().close();
});
