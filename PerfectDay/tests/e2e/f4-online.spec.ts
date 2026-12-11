// H4 contra el servidor REAL (ESP-006 §4 «Integración») con el proveedor de identidad falso (PD_AUTH_FAKE=1, solo
// test, DEC-017): editor de unidades → publicación (DEC-037) → catálogo vigente e instantánea de catálogo (DEC-036)
// → otra cuenta usa la unidad en una partida. Caminos de error: unidad inválida rechazada por el servidor con sus
// motivos junto al campo (DEC-038, DEC-040) y paquetes manipulados enviados directamente a la API (422 / 403).
// Cuentas propias (Elena, Fede, Gael) para no chocar con f3-online.spec.ts, que corre en otro worker con Ana/Bruno.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { APIResponse, Browser, Page } from "@playwright/test";
import { expect, FECHA, test } from "./evidence";
import { iaPorMi } from "./ajustes";
import { abrirEnLinea } from "./portada";

test.describe.configure({ mode: "serial" });

const URL = "/?anim=0&ia=50";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
/** La base de datos de E2E persiste entre ejecuciones: nombres únicos por ejecución. */
const RUN = Date.now().toString(36).slice(-5);

async function login(browser: Browser, alias: string): Promise<Page> {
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
  await expect(page.getByTestId("entrar-lobby")).toBeVisible();
  return page;
}

async function entrarLobby(page: Page): Promise<void> {
  await page.getByTestId("entrar-lobby").click();
  await expect(page.getByTestId("lobby")).toBeVisible();
}

async function abrirEditor(page: Page): Promise<void> {
  await abrirEnLinea(page); // DEC-094: el editor se abre desde la ventana «En línea»
  await page.getByTestId("abrir-editor").click();
  await expect(page.getByTestId("mis-unidades")).toBeVisible();
}

const campo = (page: Page, ruta: string) => page.getByTestId(`input-${ruta}`);
const error = (page: Page, ruta: string) => page.getByTestId(`error-${ruta}`);
const validacion = (page: Page) => page.getByTestId("validacion");

async function unidadNueva(page: Page, clase: string, nombre: string): Promise<void> {
  await page.getByTestId("crear-clase").selectOption(clase);
  await page.getByTestId("crear-unidad").click();
  await expect(page.getByTestId("editor-unidad")).toBeVisible();
  await campo(page, "unit.name").fill(nombre);
}

const hastaFase = (page: Page, f: string, timeout = 15_000) =>
  expect(page.getByTestId("sala")).toHaveAttribute("data-fase", f, { timeout });

const autoplay = async (p: Page) => {
  await iaPorMi(p);
};

/** Evidencia no visual (peticiones y respuestas HTTP) junto a las capturas del caso. */
function evidenciaJson(tc: string, fichero: string, datos: unknown): void {
  const dir = join(ROOT, "tests/evidence", FECHA, tc);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, fichero), JSON.stringify(datos, null, 2));
}

function dataset(nombre: string, unitName: string): Record<string, unknown> {
  const b = JSON.parse(readFileSync(join(ROOT, "tests/data/f4", nombre), "utf8")) as {
    unit: Record<string, unknown>;
  };
  return { ...b, unit: { ...b.unit, name: unitName } };
}

async function cuerpo(r: APIResponse): Promise<unknown> {
  try {
    return await r.json();
  } catch {
    return await r.text();
  }
}

test("TC-340 [servidor real, OAuth falso] Elena crea y publica una unidad con un arma nueva y Fede juega con ella", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(300_000);
  const nombre = `Falangista ${RUN}`;

  // 1. Elena crea la unidad con un arma nueva, ve el coste mínimo y publica (servidor real: POST /api/units).
  const elena = await login(browser, "Elena");
  await abrirEditor(elena);
  await evidencia(elena, "mis-unidades-elena");
  await unidadNueva(elena, "class.soldier", nombre);
  await elena.getByTestId("nueva-arma").click();
  await campo(elena, "weapons[0].name").fill("Sarisa");
  await campo(elena, "weapons[0].reach.kind").selectOption("cross");
  await campo(elena, "weapons[0].reach.max").fill("2");
  await campo(elena, "weapons[0].reach.min").fill("1");
  await campo(elena, "unit.actions[0]").selectOption("draft.arma_1");
  await elena.getByTestId("arte-sprite.soldier.2").click();
  const coste = elena.getByTestId("coste-minimo");
  await expect(coste).not.toHaveAttribute("data-valor", "");
  // El mínimo del cliente (costBreakdown compartido) coincide con el que calcula el servidor al validar.
  await expect(coste).toHaveAttribute("data-servidor", /\d+/, { timeout: 10_000 });
  const ajustar = elena.getByTestId("ajustar-coste");
  if (await ajustar.isVisible()) await ajustar.click();
  await expect(validacion(elena)).toHaveAttribute("data-estado", "valida", { timeout: 10_000 });
  const minimo = Number(await coste.getAttribute("data-valor"));
  expect(Number(await coste.getAttribute("data-servidor"))).toBe(minimo);
  await expect(elena.getByTestId("ficha-editor")).toContainText("Sarisa");
  await evidencia(elena, "editor-unidad-valida-con-coste-minimo");
  const publicada = elena.waitForResponse(
    (r) => r.url().endsWith("/api/units") && r.request().method() === "POST",
  );
  await elena.getByTestId("publicar-unidad").click();
  const resp = await publicada;
  expect(resp.status()).toBe(201);
  const pub = (await resp.json()) as { unitId: string; version: number; minCost: number };
  expect(pub.version).toBe(1);
  expect(pub.minCost).toBe(minimo);
  expect(pub.unitId).toMatch(/^unit\.p[0-9a-f]{10}_falangista_/);
  await expect(elena.getByTestId("aviso-editor")).toContainText("versión 1");
  await expect(elena.getByTestId(`editar-${pub.unitId}`)).toBeVisible();
  await evidencia(elena, "publicada");
  evidenciaJson("TC-340", "publicacion.json", { status: resp.status(), respuesta: pub });

  // 2. Elena crea una sala privada; Fede entra por código y ve la unidad de Elena con autor y versión.
  await elena.getByTestId("salir-editor").click();
  await entrarLobby(elena);
  await elena.getByTestId("crear-privada").check();
  await elena.getByTestId("crear-partida").click();
  await hastaFase(elena, "LOBBY");
  const code = ((await elena.getByTestId("codigo-partida").textContent()) ?? "").trim();
  expect(code).not.toBe("");
  const fede = await login(browser, "Fede");
  await entrarLobby(fede);
  // DEC-041: Fede ve en el historial de publicaciones del lobby la unidad de Elena con su arma nueva.
  const entrada = fede.locator(
    `[data-testid="historial-entrada"][data-unidad="${pub.unitId}"][data-version="1"]`,
  );
  await expect(entrada).toHaveAttribute("data-autor", "Elena");
  await expect(entrada).toContainText(nombre);
  await expect(entrada.locator('[data-testid="historial-item"][data-tipo="weapon"]')).toContainText(
    "Sarisa",
  );
  await evidencia(fede, "historial-lobby-fede");
  await fede.getByTestId("codigo-sala").fill(code);
  await fede.getByTestId("unirse-codigo").click();
  await hastaFase(fede, "INVITADO");
  await fede.getByTestId("aceptar").click();
  await hastaFase(fede, "EJERCITOS");
  const autoria = fede.getByTestId(`autor-${pub.unitId}`);
  await expect(autoria).toHaveAttribute("data-autor", "Elena");
  await expect(autoria).toHaveAttribute("data-version", "1");
  await expect(autoria).toContainText("Elena · v1");
  await fede.getByTestId("rango-nuevo").selectOption("1");
  await fede.getByTestId(`anadir-${pub.unitId}`).click();
  await fede.getByTestId("anadir-unit.archer").click();
  await expect(fede.getByTestId("unidad-ejercito").first()).toHaveAttribute(
    "data-unidad",
    pub.unitId,
  );
  await evidencia(fede, "ejercito-fede-con-unidad-de-elena");
  await fede.getByTestId("enviar-ejercito").click();
  await elena.getByTestId("rango-nuevo").selectOption("1");
  await elena.getByTestId("anadir-unit.soldier").click();
  await elena.getByTestId("anadir-unit.archer").click();
  await elena.getByTestId("enviar-ejercito").click();

  // 3. Mapa, despliegue y partida: la unidad de Elena está en el tablero de Fede con su sprite.
  await hastaFase(elena, "MAPA");
  await elena.getByTestId("mapa-map.original_10x10").click();
  await hastaFase(elena, "DESPLIEGUE");
  await elena.getByTestId("despliegue-auto").first().click();
  await fede.getByTestId("despliegue-auto").first().click();
  await hastaFase(elena, "LISTOS");
  await elena.getByTestId("listo").click();
  await fede.getByTestId("listo").click();
  await expect(elena.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  await expect(fede.getByTestId("partida")).toBeVisible({ timeout: 20_000 });
  await expect(fede.getByTestId("tablero")).toHaveAttribute("data-animando", "false");
  await expect
    .poll(async () => Object.values(await fede.evaluate(() => window.__pdSprites?.() ?? {})))
    .toContain("sprite.soldier.2");
  await evidencia(fede, "partida-fede-con-unidad-de-elena");
  await evidencia(elena, "partida-elena");

  // 4. Juegan (la IA juega por ambos): el registro de combate crece y la partida termina en los dos navegadores.
  const lineas = await fede.getByTestId("registro-linea").count();
  await autoplay(elena);
  await autoplay(fede);
  await expect
    .poll(() => fede.getByTestId("registro-linea").count(), { timeout: 30_000 })
    .toBeGreaterThan(lineas);
  await evidencia(fede, "combate-fede");
  await expect(fede.getByTestId("fin-partida")).toBeVisible({ timeout: 180_000 });
  await expect(elena.getByTestId("fin-partida")).toBeVisible({ timeout: 30_000 });
  await evidencia(fede, "fin-fede");
  await evidencia(elena, "fin-elena");
  await elena.context().close();
  await fede.context().close();
});

test("TC-341 [servidor real, OAuth falso] una unidad con coste por debajo del mínimo y un atributo fuera de rango no se publica y muestra los errores del servidor junto a su campo", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(90_000);
  const elena = await login(browser, "Elena");
  const antes = (await (await elena.request.get("/api/units/mine")).json()) as unknown[];
  await abrirEditor(elena);
  await unidadNueva(elena, "class.archer", `Invalido ${RUN}`);
  // ATQ 8: pasa el esquema (0..10) pero supera el límite de balance (6), que solo comprueba el servidor al
  // validar; coste base 1: por debajo del mínimo point-buy.
  const validada = elena.waitForResponse((r) => {
    if (!r.url().endsWith("/api/units/validate")) return false;
    const b = r.request().postDataJSON() as {
      unit?: { baseAttrs?: { ATQ?: number }; baseCost?: number };
    };
    return b.unit?.baseAttrs?.ATQ === 8 && b.unit.baseCost === 1;
  });
  await campo(elena, "unit.baseAttrs.ATQ").fill("8");
  await campo(elena, "unit.baseCost").fill("1");
  const r = await validada;
  const val = (await r.json()) as {
    ok: boolean;
    minCost: number | null;
    errors: { path: string; code: string }[];
  };
  expect(val.ok).toBe(false);
  expect(val.errors).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ path: "unit.baseAttrs.ATQ", code: "LIMITE_BALANCE" }),
      expect.objectContaining({ path: "unit.baseCost", code: "COSTE_INSUFICIENTE" }),
    ]),
  );
  evidenciaJson("TC-341", "validate.json", {
    peticion: r.request().postDataJSON(),
    respuesta: val,
  });
  await expect(error(elena, "unit.baseAttrs.ATQ")).toContainText("supera el máximo 6");
  await expect(error(elena, "unit.baseCost")).toContainText("inferior al coste mínimo");
  await expect(validacion(elena)).toHaveAttribute("data-estado", "errores");
  await expect(elena.getByTestId("coste-insuficiente")).toBeVisible();
  await expect(elena.getByTestId("publicar-unidad")).toBeDisabled();
  await evidencia(elena, "errores-del-servidor-por-campo");
  // No se ha publicado nada.
  const despues = (await (await elena.request.get("/api/units/mine")).json()) as unknown[];
  expect(despues.length).toBe(antes.length);
  await elena.context().close();
});

test("TC-342 [servidor real, OAuth falso] paquetes manipulados enviados directamente a la API se rechazan con 422 y motivos; un no autor recibe 403", async ({
  browser,
  evidencia,
}) => {
  test.setTimeout(90_000);
  const log: unknown[] = [];
  const llamar = async (
    quien: string,
    page: Page,
    method: "POST" | "PUT",
    path: string,
    data: unknown,
  ): Promise<{ status: number; body: unknown }> => {
    const r = await page.request.fetch(`/api${path}`, { method, data });
    const out = { status: r.status(), body: await cuerpo(r) };
    log.push({ quien, method, path, peticion: data, ...out });
    return out;
  };

  // Elena, con su cookie de sesión, salta el editor y envía paquetes manipulados a la API.
  const elena = await login(browser, "Elena");
  const corto = await llamar(
    "Elena",
    elena,
    "POST",
    "/units",
    dataset("unit-bundle-coste-insuficiente.json", `Tramposo ${RUN}`),
  );
  expect(corto.status).toBe(422);
  expect(corto.body).toMatchObject({
    code: "UNIDAD_INVALIDA",
    errors: expect.arrayContaining([
      expect.objectContaining({ path: "unit.baseCost", code: "COSTE_INSUFICIENTE" }),
    ]),
  });
  const fuera = await llamar(
    "Elena",
    elena,
    "POST",
    "/units",
    dataset("unit-bundle-fuera-de-balance.json", `Tramposo ${RUN}`),
  );
  expect(fuera.status).toBe(422);
  expect(fuera.body).toMatchObject({
    code: "UNIDAD_INVALIDA",
    errors: expect.arrayContaining([
      expect.objectContaining({ path: "unit.baseAttrs.ATQ", code: "LIMITE_BALANCE" }),
    ]),
  });
  const mine = (await (await elena.request.get("/api/units/mine")).json()) as { name: string }[];
  expect(mine.map((u) => u.name)).not.toContain(`Tramposo ${RUN}`);

  // Una unidad válida de Elena (versión 1) …
  const valida = await llamar(
    "Elena",
    elena,
    "POST",
    "/units",
    dataset("unit-bundle-valido.json", `Ballestero ${RUN}`),
  );
  expect(valida.status).toBe(201);
  const unitId = (valida.body as { unitId: string }).unitId;

  // … y Gael (otra cuenta) intenta publicar una versión nueva: 403 NO_ES_AUTOR.
  const gael = await login(browser, "Gael");
  const ajena = await llamar(
    "Gael",
    gael,
    "PUT",
    `/units/${unitId}`,
    dataset("unit-bundle-valido.json", `Ballestero robado ${RUN}`),
  );
  expect(ajena.status).toBe(403);
  expect(ajena.body).toMatchObject({ code: "NO_ES_AUTOR" });
  const versiones = (await (await gael.request.get(`/api/units/${unitId}/versions`)).json()) as {
    version: number;
    authorAlias: string;
  }[];
  expect(versiones).toHaveLength(1);
  expect(versiones[0]).toMatchObject({ version: 1, authorAlias: "Elena" });
  evidenciaJson("TC-342", "http.json", { peticiones: log, versiones });

  // Capturas: la API devuelve los motivos; Mis unidades de Elena muestra solo la válida, en versión 1.
  await elena.goto(
    `data:text/html;charset=utf-8,${encodeURIComponent(
      `<pre style="font:13px monospace;white-space:pre-wrap">${JSON.stringify(
        { "POST coste insuficiente": corto, "POST fuera de balance": fuera, "PUT de Gael": ajena },
        null,
        2,
      ).replace(/</g, "&lt;")}</pre>`,
    )}`,
  );
  await evidencia(elena, "respuestas-422-y-403");
  await elena.goto(URL);
  await abrirEditor(elena);
  const fila = elena.locator(`[data-testid="mi-unidad"][data-unidad="${unitId}"]`);
  await expect(fila).toHaveAttribute("data-version", "1");
  await evidencia(elena, "mis-unidades-sin-la-manipulada");
  await elena.context().close();
  await gael.context().close();
});
