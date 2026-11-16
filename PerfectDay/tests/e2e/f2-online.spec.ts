// H2 vertical slice: dos navegadores contra el servidor autoritativo (DEC-003, DEC-029).
// Sin cuentas hasta F3 (DEC-017): los jugadores entran con nombre; el proveedor OAuth falso llegará entonces.
import type { Browser, Page } from "@playwright/test";
import { expect, test } from "./evidence";

test.describe.configure({ mode: "serial" });

async function player(browser: Browser, name: string): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/?anim=0&ia=50");
  await page.getByTestId("nombre").fill(name);
  return page;
}

async function startMatch(browser: Browser): Promise<{ ana: Page; bruno: Page; code: string }> {
  const ana = await player(browser, "Ana");
  await ana.getByTestId("crear-online").click();
  const code = (await ana.getByTestId("codigo-partida").textContent())?.trim() ?? "";
  expect(code).not.toBe("");
  const bruno = await player(browser, "Bruno");
  await bruno.getByTestId("codigo-sala").fill(code);
  await bruno.getByTestId("unirse-online").click();
  await expect(ana.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
  await expect(bruno.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
  return { ana, bruno, code };
}

const autoplay = async (p: Page) => {
  const box = p.getByTestId("ia-por-mi");
  if (!(await box.isChecked())) await box.check();
};

test("TC-141 [sin OAuth hasta F3] dos navegadores completan una partida 1v1 contra el servidor", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(180_000);
  const { ana, bruno } = await startMatch(browser);
  await evidencia(ana, "inicio-ana");
  await evidencia(bruno, "inicio-bruno");
  await expect(ana.getByTestId("mi-bando")).toContainText("bando A");
  await expect(bruno.getByTestId("mi-bando")).toContainText("bando B");
  // Intención inválida: quien no tiene el turno no puede actuar (el servidor la rechazaría; la UI no la ofrece).
  const turnoAna = await ana.getByTestId("turno").getAttribute("data-mi-turno");
  const turnoBruno = await bruno.getByTestId("turno").getAttribute("data-mi-turno");
  expect([turnoAna, turnoBruno].sort()).toEqual(["false", "true"]);
  const relojInicial = await ana.getByTestId("reloj").textContent();
  await autoplay(ana);
  await autoplay(bruno);
  await expect(ana.getByTestId("reloj")).not.toHaveText(relojInicial ?? "", { timeout: 30_000 });
  await evidencia(ana, "combate-ana");
  await evidencia(bruno, "combate-bruno");
  await expect(ana.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
  await expect(bruno.getByTestId("fin-partida")).toBeVisible({ timeout: 30_000 });
  // Ambos ven el mismo final.
  await expect(bruno.getByTestId("ganador")).toHaveText(
    (await ana.getByTestId("ganador").textContent()) ?? "",
  );
  await expect(bruno.getByTestId("reloj")).toHaveText(
    (await ana.getByTestId("reloj").textContent()) ?? "",
  );
  await evidencia(ana, "fin-ana");
  await evidencia(bruno, "fin-bruno");
});

test("TC-146 [sin OAuth hasta F3] un jugador recarga a mitad de partida y vuelve al estado exacto", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(180_000);
  const { ana, bruno } = await startMatch(browser);
  const relojInicial = await ana.getByTestId("reloj").textContent();
  await autoplay(ana);
  await autoplay(bruno);
  await expect(ana.getByTestId("reloj")).not.toHaveText(relojInicial ?? "", { timeout: 30_000 });
  // Pausa: nadie juega mientras Bruno está fuera, para comparar estados exactos.
  await ana.getByTestId("ia-por-mi").uncheck();
  await bruno.getByTestId("ia-por-mi").uncheck();
  await ana.waitForTimeout(1500);
  const relojAntes = await ana.getByTestId("reloj").textContent();
  expect(relojAntes).not.toBe(relojInicial);
  await evidencia(bruno, "antes-de-recargar");
  // Bruno sale de la página y vuelve en la misma pestaña, que conserva el token de reconexión.
  await bruno.goto("about:blank");
  await expect(ana.getByTestId("rival-desconectado")).toBeVisible({ timeout: 15_000 });
  await evidencia(ana, "durante-desconexion-ana");
  await bruno.goto("/?anim=0&ia=50");
  await expect(bruno.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
  await expect(bruno.getByTestId("reloj")).toHaveText(relojAntes ?? "", { timeout: 10_000 });
  await expect(bruno.getByTestId("mi-bando")).toContainText("bando B");
  await expect(ana.getByTestId("rival-desconectado")).toHaveCount(0, { timeout: 10_000 });
  await evidencia(bruno, "despues-de-recargar");
  // La partida sigue hasta el final tras la reconexión.
  await autoplay(ana);
  await autoplay(bruno);
  await expect(ana.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
  await expect(bruno.getByTestId("fin-partida")).toBeVisible({ timeout: 30_000 });
  await evidencia(bruno, "fin-tras-reconexion");
});
