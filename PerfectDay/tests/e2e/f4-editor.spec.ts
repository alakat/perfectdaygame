// F4 carril C (ESP-006 §4): editor de unidades, catálogo en línea con autoría, rejilla 9×9,
// calculadora de daño, errores del servidor por campo y biblioteca de sprites procedural (DEC-039),
// con el servidor FALSO del cliente (?falso=1). Los mismos flujos contra el servidor real (dos
// navegadores, proveedor OAuth falso) se hacen al integrar con el carril S (H4).
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { abrirEnLinea } from "./portada";

declare global {
  interface Window {
    __pdSprites?: () => Record<string, string | null>;
  }
}

/** Servidor falso: rival con reacciones cada 300 ms, IA rápida y semilla fija. */
const FALSO = "/?falso=1&retardo=300&ia=40&anim=0&semilla=7";
/** IA lenta: el tablero se inspecciona antes de que la IA mueva o ataque. */
const IA_LENTA = "/?falso=1&retardo=300&ia=5000&anim=0&semilla=7";

async function login(page: Page, url = FALSO, alias = "Ana"): Promise<void> {
  await page.goto(url);
  await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
  await page.getByTestId("login-fake-nombre").fill(alias);
  await page.getByTestId("login-fake").click();
  const confirmar = page.getByTestId("alias-confirmar");
  await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
  if (await confirmar.isVisible()) await confirmar.click();
  await expect(page.getByTestId("entrar-lobby")).toBeVisible();
}

async function abrirEditor(page: Page, url = FALSO): Promise<void> {
  await login(page, url);
  await page.getByTestId("abrir-editor").click();
  await expect(page.getByTestId("mis-unidades")).toBeVisible();
}

const campo = (page: Page, ruta: string) => page.getByTestId(`input-${ruta}`);
const error = (page: Page, ruta: string) => page.getByTestId(`error-${ruta}`);
const validacion = (page: Page) => page.getByTestId("validacion");

/** Unidad nueva de la clase dada (formulario vacío por defecto). */
async function unidadNueva(page: Page, clase = "class.archer"): Promise<void> {
  await page.getByTestId("crear-clase").selectOption(clase);
  await page.getByTestId("crear-unidad").click();
  await expect(page.getByTestId("editor-unidad")).toBeVisible();
}

/** Arma nueva n.º `i` (0..3) con nombre y alcance dados. */
async function armaNueva(
  page: Page,
  i: number,
  nombre: string,
  alcance: { kind: string; min: number; max: number },
): Promise<void> {
  await page.getByTestId("nueva-arma").click();
  await campo(page, `weapons[${i}].name`).fill(nombre);
  await campo(page, `weapons[${i}].reach.kind`).selectOption(alcance.kind);
  await campo(page, `weapons[${i}].reach.max`).fill(String(alcance.max));
  await campo(page, `weapons[${i}].reach.min`).fill(String(alcance.min));
}

/** Si el coste base declarado queda por debajo del mínimo en vivo, lo ajusta con «Ajustar al mínimo». */
async function declararCosteMinimo(page: Page): Promise<void> {
  await expect(page.getByTestId("coste-minimo")).not.toHaveAttribute("data-valor", "");
  const ajustar = page.getByTestId("ajustar-coste");
  if (await ajustar.isVisible()) await ajustar.click();
  await expect(page.getByTestId("coste-insuficiente")).toHaveCount(0);
}

async function hastaFase(page: Page, f: string, timeout = 10_000) {
  await expect(page.getByTestId("sala")).toHaveAttribute("data-fase", f, { timeout });
}

test.describe("F4 editor de unidades con servidor falso", () => {
  test("TC-131 [cliente, servidor falso] duplicar el arquero con un arco largo nuevo y sprite, publicar y jugar con él", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(90_000);
    await abrirEditor(page, IA_LENTA);
    await expect(page.getByTestId("sin-unidades")).toBeVisible();
    await evidencia(page, "mis-unidades-vacia");
    await page.getByTestId("duplicar-origen").selectOption("unit.archer");
    await page.getByTestId("duplicar-unidad").click();
    await expect(campo(page, "unit.name")).toHaveValue("Arquero (copia)");
    await campo(page, "unit.name").fill("Arquero largo");
    // manhattan 2–4 = 36 casillas (2–5 serían 56, por encima del límite de balance de 40, DEC-038).
    await armaNueva(page, 0, "Arco largo", { kind: "manhattan", min: 2, max: 4 });
    await campo(page, "unit.actions[0]").selectOption("draft.arma_1");
    await expect(page.getByTestId("rejilla-weapons[0]")).toHaveAttribute("data-alcance", "36");
    await page.getByTestId("arte-sprite.archer.2").click();
    await expect(page.getByTestId("arte-sprite.archer.2")).toHaveAttribute("aria-checked", "true");
    // Con el point-buy real (DEC-038) el arco largo sube el coste mínimo por encima del declarado del
    // arquero: el editor lo marca y el autor declara al menos el mínimo.
    await declararCosteMinimo(page);
    await expect(validacion(page)).toHaveAttribute("data-estado", "valida");
    await expect(page.getByTestId("coste-minimo")).toBeVisible();
    await expect(page.getByTestId("ficha-editor")).toContainText("Arco largo");
    await evidencia(page, "editor-arco-largo-valido");
    await page.getByTestId("publicar-unidad").click();
    await expect(page.getByTestId("aviso-editor")).toContainText("versión 1");
    const mia = page.getByTestId("mi-unidad");
    await expect(mia).toHaveCount(1);
    const unitId = (await mia.getAttribute("data-unidad")) ?? "";
    expect(unitId).toMatch(/^unit\.p[a-z0-9_]+$/);
    await evidencia(page, "publicada");

    // La unidad publicada aparece en la creación de ejército con su autoría (sin reiniciar nada).
    await page.getByTestId("salir-editor").click();
    await page.getByTestId("entrar-lobby").click();
    await page.getByTestId("crear-ia").check();
    await page.getByTestId("crear-partida").click();
    await hastaFase(page, "INVITADO");
    await page.getByTestId("aceptar").click();
    await hastaFase(page, "EJERCITOS");
    await expect(page.getByTestId(`autor-${unitId}`)).toHaveAttribute("data-autor", "Ana");
    await expect(page.getByTestId(`autor-${unitId}`)).toContainText("Ana · v1");
    await page.getByTestId(`anadir-${unitId}`).click();
    await page.getByTestId("anadir-unit.soldier").click();
    await evidencia(page, "ejercito-con-unidad-propia");
    await page.getByTestId("enviar-ejercito").click();
    await hastaFase(page, "MAPA");
    await page.getByTestId("mapa-map.vado_12x9").click();
    await hastaFase(page, "DESPLIEGUE");
    await page.getByTestId("despliegue-auto").click();
    await hastaFase(page, "LISTOS");
    await page.getByTestId("listo").click();
    await expect(page.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false");
    // El tablero dibuja con el sprite elegido la unidad propia y la del rival (que la usa también). Las fichas
    // salen cuando la escena termina de precargar las texturas (DEC-089): se espera a que estén.
    await expect
      .poll(
        async () => Object.keys(await page.evaluate(() => window.__pdSprites?.() ?? {})).length,
        {
          timeout: 15_000,
        },
      )
      .toBeGreaterThan(0);
    const sprites = await page.evaluate(() => window.__pdSprites?.() ?? {});
    expect(
      Object.values(sprites).filter((s) => s === "sprite.archer.2").length,
    ).toBeGreaterThanOrEqual(2);
    expect(Object.values(sprites)).toContain(null); // las originales siguen con su ficha por defecto
    await evidencia(page, "partida-con-sprite");
  });

  test("TC-132 [cliente, servidor falso] una unidad inválida no se puede publicar y muestra los errores por campo", async ({
    page,
    evidencia,
  }) => {
    await abrirEditor(page);
    await unidadNueva(page);
    await campo(page, "unit.baseAttrs.ATQ").fill("15");
    await campo(page, "unit.name").fill("");
    await expect(error(page, "unit.baseAttrs.ATQ")).toHaveText("Como máximo 10.");
    await expect(error(page, "unit.name")).toHaveText("Al menos 1 carácter.");
    await expect(page.getByTestId("publicar-unidad")).toBeDisabled();
    await expect(validacion(page)).toHaveAttribute("data-estado", "errores");
    await expect(page.getByTestId("resumen-error")).toHaveCount(2);
    await expect(page.getByTestId("ficha-editor-vacia")).toBeVisible();
    await evidencia(page, "errores-por-campo");
    await campo(page, "unit.baseAttrs.ATQ").fill("3");
    await campo(page, "unit.name").fill("Tiradora");
    await expect(error(page, "unit.baseAttrs.ATQ")).toHaveCount(0);
    await expect(validacion(page)).toHaveAttribute("data-estado", "valida");
    await expect(page.getByTestId("publicar-unidad")).toBeEnabled();
    await evidencia(page, "corregida");
  });

  test("TC-329 [cliente, servidor falso] la creación de ejército en línea usa el catálogo vigente con autor y versión", async ({
    page,
    evidencia,
  }) => {
    await login(page);
    await page.getByTestId("entrar-lobby").click();
    await page.getByTestId("crear-ia").check();
    await page.getByTestId("crear-partida").click();
    await hastaFase(page, "INVITADO");
    await page.getByTestId("aceptar").click();
    await hastaFase(page, "EJERCITOS");
    // Catálogo descargado (hash de la instantánea de catálogo) con la unidad de Carla.
    await expect(page.getByTestId("sala")).toHaveAttribute("data-catalogo", /^sha256:/);
    const carla = page.locator('[data-autor="Carla"]');
    await expect(carla).toHaveCount(1);
    await expect(carla).toContainText("Carla · v1");
    await expect(page.getByTestId("autor-unit.archer")).toHaveAttribute("data-autor", "PerfectDay");
    await evidencia(page, "catalogo-con-autoria");
  });

  test("TC-330 [cliente, servidor falso] arma nueva: primitivas y previsualización de alcance y área en la rejilla 9×9", async ({
    page,
    evidencia,
  }) => {
    await abrirEditor(page);
    await unidadNueva(page);
    await armaNueva(page, 0, "Mortero", { kind: "manhattan", min: 2, max: 4 });
    const rejilla = page.getByTestId("rejilla-weapons[0]");
    await expect(rejilla).toHaveAttribute("data-alcance", "36");
    await page.getByTestId("usar-weapons[0].area").click();
    await campo(page, "weapons[0].area.kind").selectOption("square");
    await campo(page, "weapons[0].area.max").fill("1");
    await page.getByTestId("rejilla-weapons[0]-4-1").click(); // a 3 casillas: dentro del alcance
    await expect(rejilla).toHaveAttribute("data-area", "9");
    await evidencia(page, "alcance-y-area");
    await page.getByTestId("rejilla-weapons[0]-4-3").click(); // a 1 casilla: fuera (mínimo 2)
    await expect(rejilla).toHaveAttribute("data-area", "0");
    await expect(page.getByTestId("seccion-nuevas")).toContainText("objetivo fuera de alcance");
    await campo(page, "weapons[0].reach.kind").selectOption("cross");
    await expect(rejilla).toHaveAttribute("data-alcance", "12");
    await evidencia(page, "objetivo-fuera-de-alcance-y-cruz");
  });

  test("TC-331 [cliente, servidor falso] calculadora de daño esperado frente a una unidad de referencia", async ({
    page,
    evidencia,
  }) => {
    await abrirEditor(page);
    await unidadNueva(page);
    await armaNueva(page, 0, "Maza", { kind: "cross", min: 1, max: 1 });
    const esperado = page.getByTestId("calculadora-weapons[0]-esperado");
    await page.getByTestId("calculadora-weapons[0]-referencia").selectOption("unit.mage");
    const contraMago = Number(await esperado.getAttribute("data-valor"));
    await page.getByTestId("calculadora-weapons[0]-referencia").selectOption("unit.goliath");
    const contraGoliat = Number(await esperado.getAttribute("data-valor"));
    expect(contraMago).toBeGreaterThan(contraGoliat); // el goliat tiene más RES
    await campo(page, "weapons[0].strength").fill("6");
    await expect
      .poll(async () => Number(await esperado.getAttribute("data-valor")))
      .toBeGreaterThan(contraGoliat);
    await evidencia(page, "calculadora-goliat");
    // Error: un campo numérico vacío no rompe la calculadora; la avisa y marca el campo.
    await campo(page, "weapons[0].strength").fill("");
    await expect(error(page, "weapons[0].strength")).toBeVisible();
    await expect(page.getByTestId("arma-0")).toContainText("Completa los campos numéricos");
    await evidencia(page, "calculadora-campo-vacio");
  });

  test("TC-332 [cliente, servidor falso] los errores que solo detecta el servidor se muestran junto a su campo", async ({
    page,
    evidencia,
  }) => {
    await abrirEditor(page);
    await unidadNueva(page);
    await campo(page, "unit.name").fill("Arquero idiota");
    await expect(error(page, "unit.name")).toContainText("palabra no permitida");
    await expect(page.getByTestId("resumen-error")).toHaveAttribute(
      "data-codigo",
      "TEXTO_NO_PERMITIDO",
    );
    await expect(page.getByTestId("publicar-unidad")).toBeDisabled();
    await evidencia(page, "error-servidor-al-validar");
  });

  test("TC-333 [cliente, servidor falso] un 422 al publicar marca el campo rechazado y no publica", async ({
    page,
    evidencia,
  }) => {
    await abrirEditor(page, `${FALSO}&validacion=esquema`);
    await unidadNueva(page);
    await campo(page, "unit.name").fill("Lancero tonto");
    await expect(validacion(page)).toHaveAttribute("data-estado", "valida");
    await page.getByTestId("publicar-unidad").click();
    await expect(page.getByTestId("error-publicar")).toContainText("UNIDAD_INVALIDA");
    await expect(error(page, "unit.name")).toContainText("palabra no permitida");
    await expect(validacion(page)).toHaveAttribute("data-estado", "rechazada");
    await evidencia(page, "rechazo-422-por-campo");
    await page.getByTestId("cancelar-edicion").click();
    await expect(page.getByTestId("sin-unidades")).toBeVisible();
  });

  test("TC-334 [cliente, servidor falso] biblioteca de sprites: tres variantes por clase y el tablero usa spriteId", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(60_000);
    await abrirEditor(page, IA_LENTA);
    await unidadNueva(page, "class.mage");
    const sprites = page.getByTestId("selector-sprite").locator("button");
    await expect(sprites).toHaveCount(3);
    await expect(page.getByTestId("arte-sprite.mage.1")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("selector-icon").locator("button")).toHaveCount(3);
    await campo(page, "unit.classId").selectOption("class.goliath");
    await expect(page.getByTestId("arte-sprite.goliath.1")).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("arte-sprite.goliath.3").click();
    await page.getByTestId("arte-icon.goliath.2").click();
    await evidencia(page, "selector-de-sprites");
    // La unidad de Carla (sprite.soldier.3) se dibuja con su sprite; las originales, con la inicial.
    await page.getByTestId("cancelar-edicion").click();
    await page.getByTestId("salir-editor").click();
    await page.getByTestId("entrar-lobby").click();
    await page.getByTestId("crear-ia").check();
    await page.getByTestId("crear-partida").click();
    await hastaFase(page, "INVITADO");
    await page.getByTestId("aceptar").click();
    await hastaFase(page, "EJERCITOS");
    await page.locator('[data-autor="Carla"]').waitFor();
    const carlaId = await page
      .locator('[data-autor="Carla"]')
      .getAttribute("data-testid")
      .then((t) => (t ?? "").replace(/^autor-/, ""));
    await page.getByTestId(`anadir-${carlaId}`).click();
    await page.getByTestId("anadir-unit.archer").click();
    await page.getByTestId("enviar-ejercito").click();
    await hastaFase(page, "MAPA");
    await page.getByTestId("mapa-map.vado_12x9").click();
    await hastaFase(page, "DESPLIEGUE");
    await page.getByTestId("despliegue-auto").click();
    await hastaFase(page, "LISTOS");
    await page.getByTestId("listo").click();
    await expect(page.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false");
    // La escena de Phaser crea las fichas al terminar de precargar las texturas (DEC-089): con la máquina cargada
    // llega después de `data-animando="false"`, así que se espera a que estén las fichas.
    const enTablero = () => page.evaluate(() => window.__pdSprites?.() ?? {});
    await expect
      .poll(async () => (await enTablero()).A1, { timeout: 15_000 })
      .toBe("sprite.soldier.3");
    const s = await enTablero();
    expect(Object.values(s).filter((v) => v === null).length).toBeGreaterThan(0);
    await evidencia(page, "tablero-con-sprite-de-carla");
  });

  test("TC-335 [cliente, servidor falso] mis unidades: versión nueva, historial de versiones y duplicado propio", async ({
    page,
    evidencia,
  }) => {
    await abrirEditor(page);
    await unidadNueva(page, "class.soldier");
    await campo(page, "unit.name").fill("Hoplita");
    await armaNueva(page, 0, "Sarisa", { kind: "cross", min: 1, max: 2 });
    await campo(page, "unit.actions[0]").selectOption("draft.arma_1");
    await expect(validacion(page)).toHaveAttribute("data-estado", "valida");
    await page.getByTestId("publicar-unidad").click();
    await expect(page.getByTestId("mi-unidad")).toHaveAttribute("data-version", "1");
    const unitId = (await page.getByTestId("mi-unidad").getAttribute("data-unidad")) ?? "";
    await page.getByTestId(`editar-${unitId}`).click();
    await expect(page.getByTestId("editor-unidad")).toHaveAttribute("data-editando", unitId);
    // El arma propia vuelve como borrador de la unidad.
    await expect(campo(page, "weapons[0].name")).toHaveValue("Sarisa");
    await campo(page, "unit.baseAttrs.DEF").fill("3");
    await declararCosteMinimo(page); // más DEF sube el coste mínimo (point-buy real, DEC-038)
    await expect(validacion(page)).toHaveAttribute("data-estado", "valida");
    await page.getByTestId("publicar-unidad").click();
    await expect(page.getByTestId("aviso-editor")).toContainText("versión 2");
    await expect(page.getByTestId("mi-unidad")).toHaveAttribute("data-version", "2");
    await page.getByTestId(`versiones-${unitId}`).click();
    await expect(page.getByTestId(`lista-versiones-${unitId}`).locator("li")).toHaveCount(2);
    await evidencia(page, "dos-versiones");
    await page.getByTestId("duplicar-origen").selectOption(unitId);
    await page.getByTestId("duplicar-unidad").click();
    await expect(campo(page, "unit.name")).toHaveValue("Hoplita (copia)");
    await expect(campo(page, "weapons[0].name")).toHaveValue("Sarisa");
    await expect(page.getByTestId("editor-unidad")).toHaveAttribute("data-editando", "");
    await evidencia(page, "duplicado-propio");
  });
});
