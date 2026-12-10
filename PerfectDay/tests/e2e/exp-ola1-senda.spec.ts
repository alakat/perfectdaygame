// Ola 1 de feedback al jugador en La Senda (okf/plan/ANALISIS-feedback-y-dano.md y PENDIENTES-exp-cartucho.md):
// A-03 parte de la acción (TC-950..TC-955), A-04 consecuencias de la batalla a la vista con el desglose de las
// provisiones (TC-956, TC-957), A-06 modificador de batalla visible (TC-958, TC-959), A-07 derrota explicada
// (TC-960, TC-961), A-10 ayuda con las cifras reales (TC-962) y P-04 experiencia final en las decisiones (TC-963,
// TC-964). Todo a 1280×720, la pantalla pequeña de Miki. Los valores esperados salen del núcleo y de la
// configuración, nunca escritos a mano. Evidencias en tests/evidence/<fecha>/EXP-OLA1/<TC>/ y copia para revisión
// en okf/arte/exp-arte/o1s-<TC>-NN-*.png (PD_CAPTURAS cambia esa carpeta; el worktree la apunta al checkout principal).
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyAction,
  arrivals,
  effectiveConfig,
  previewExperience,
  utPerStretch,
  type RunEvent,
  type RunState,
} from "../../packages/senda/src/index";
import { ayudaDe } from "../../apps/client/src/game/ayuda";
import { textoExperienciaFinal } from "../../apps/client/src/game/senda/botin";
import { formatFranja } from "../../apps/client/src/game/senda/format";
import { TEXTO_NUEVO_DIA } from "../../apps/client/src/game/senda/parte";
import { desgloseRecompensa, explicacionDerrota } from "../../apps/client/src/game/senda/tras";
import { FECHA, tcDe } from "./evidence";
import {
  batallaTerminada,
  conPrimeraParada,
  continuar,
  deNoche,
  elegirParada,
  enMapaA,
  enModo,
  enParada,
  inyectar,
  inyectarBatalla,
  leerGuardado,
  marcharA,
  nueva,
  SEMILLA,
  sendaCtx,
  sinMalosEncuentros,
} from "./senda-fixtures";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");
const PEQUENA = { width: 1280, height: 720 };
const CARGA = { timeout: 60_000 };

const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, "EXP-OLA1", tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const nombre = `${String(n).padStart(2, "0")}-${paso}.png`;
      const path = join(dir, nombre);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `o1s-${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

test.use({ viewport: PEQUENA });

const ctx = sendaCtx();
const config = effectiveConfig(ctx, 0);

async function caja(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error("sin caja");
  return b;
}

/** El elemento cabe entero en la ventana de 1280×720. */
async function dentro(l: Locator): Promise<boolean> {
  const b = await caja(l);
  return b.x >= 0 && b.y >= 0 && b.x + b.width <= PEQUENA.width && b.y + b.height <= PEQUENA.height;
}

/** Lo que devolvería el núcleo al aplicar la acción (para comparar con lo que pinta la pantalla). */
function resultado(run: RunState, action: Parameters<typeof applyAction>[2]) {
  const r = applyAction(ctx, run, action);
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r;
}

const linea = (page: Page, id: string) => page.getByTestId(`senda-parte-linea-${id}`);

/** El parte está anclado justo debajo de la cabecera de la senda y entero dentro de la ventana. */
async function ancladoBajoLaCabecera(page: Page): Promise<void> {
  const parte = page.getByTestId("senda-parte");
  await expect(parte).toBeVisible();
  await expect
    .poll(async () => {
      const p = await caja(parte);
      const c = await caja(page.getByTestId("senda-cabecera"));
      return (await dentro(parte)) && p.y >= c.y + c.height && p.y - (c.y + c.height) <= 16;
    })
    .toBe(true);
  expect(await parte.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
}

/** De la batalla retomada (ya terminada) a «Tras la batalla». */
async function aTras(page: Page): Promise<void> {
  await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
  await page.getByTestId("nueva-partida").click();
  await expect(page.getByTestId("senda-tras")).toBeVisible();
}

/** Senda ante «El cofre sellado» en la que abrirlo da el resultado de azar pedido (se prueban semillas). */
function anteElCofre(salio: boolean): { run: RunState; eventos: readonly RunEvent[] } {
  for (let seed = SEMILLA; seed < SEMILLA + 4000; seed++) {
    const run = enParada("encrucijada", nueva(seed));
    if (run.pendiente?.fase !== "encrucijada" || run.pendiente.encuentroId !== "cofre") continue;
    const r = applyAction(ctx, run, { type: "elegirOpcion", opcionId: "abrir" });
    if (!r.ok) continue;
    const azar = r.eventos.find((e) => e.tipo === "azarResuelto");
    const obtenida = r.eventos.some((e) => e.tipo === "reliquiaObtenida");
    if (azar?.tipo === "azarResuelto" && azar.salio === salio && obtenida)
      return { run, eventos: r.eventos };
  }
  throw new Error("ninguna semilla da ese resultado en el cofre");
}

/** Senda ante la encrucijada `id` (se prueban semillas), con la senda preparada antes de marchar. */
function anteEncuentro(id: string, preparar: (r: RunState) => RunState = (r) => r): RunState {
  for (let seed = SEMILLA; seed < SEMILLA + 4000; seed++) {
    const run = enParada("encrucijada", preparar(nueva(seed)));
    if (run.pendiente?.fase === "encrucijada" && run.pendiente.encuentroId === id) return run;
  }
  throw new Error(`no sale el encuentro ${id}`);
}

test.describe("A-03 parte de la acción", () => {
  test("TC-950 una marcha deja un aviso breve anclado bajo la cabecera con el reloj antes → después, que no tapa nada y se cierra solo", async ({
    page,
    evidencia,
  }) => {
    const run = conPrimeraParada("campamento", nueva());
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    const r = resultado(run, { type: "elegirParada", paradaId: l.paradaId });
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-parte")).toHaveCount(0);
    await marcharA(page, l.paradaId);
    const parte = page.getByTestId("senda-parte");
    await expect(parte).toHaveAttribute("data-modo", "breve");
    await expect(parte).toHaveAttribute("role", "status");
    await expect(page.getByTestId("senda-parte-titulo")).toHaveText("Marcha");
    await expect(linea(page, "reloj")).toHaveText(
      `Reloj: ${formatFranja(config, run.reloj)} → ${formatFranja(config, r.run.reloj)} (+${l.tramos} tramos).`,
    );
    await ancladoBajoLaCabecera(page);
    // Aviso breve: sin botón, no recibe el ratón (no puede tapar un control) y la pantalla de debajo se usa ya.
    await expect(page.getByTestId("senda-parte-cerrar")).toHaveCount(0);
    expect(await parte.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    await expect(page.getByTestId("senda-campamento")).toBeVisible();
    await evidencia(page, "parte-breve-de-la-marcha");
    await expect(parte).toHaveCount(0, { timeout: 15_000 });
    await evidencia(page, "se-cierra-solo");
  });

  test("TC-951 una opción con azar dice qué salió: abrir el cofre y que salga la reliquia, con su nombre, en un parte que hay que leer", async ({
    page,
    evidencia,
  }) => {
    const { run, eventos } = anteElCofre(false);
    const obtenida = eventos.find((e) => e.tipo === "reliquiaObtenida");
    if (obtenida?.tipo !== "reliquiaObtenida") throw new Error("sin reliquia");
    expect(obtenida.clase).toBe("reliquia");
    const def = config.reliquias.lista.find((x) => x.id === obtenida.reliquiaId);
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-encrucijada")).toBeVisible();
    await evidencia(page, "antes-de-abrir-el-cofre");
    await page.getByTestId("senda-opcion-abrir").click();
    const parte = page.getByTestId("senda-parte");
    await expect(parte).toHaveAttribute("data-modo", "leer");
    await expect(parte).toHaveAttribute("role", "alertdialog");
    await expect(page.getByTestId("senda-parte-titulo")).toHaveText("El cofre sellado");
    const azar = parte.locator('[data-clase="azar"]');
    await expect(azar).toHaveText(
      "La suerte decidió: salió «una reliquia al azar» (tenía un 70 % de probabilidad).",
    );
    await expect(linea(page, `reliquia-${obtenida.reliquiaId}`)).toContainText(
      `Reliquia obtenida: ${def?.name}`,
    );
    await ancladoBajoLaCabecera(page);
    await expect(page.getByTestId("senda-parte-cerrar")).toBeFocused();
    await evidencia(page, "parte-dice-que-salio");
    // No se cierra solo: sigue ahí hasta «Entendido».
    await page.waitForTimeout(1_500);
    await expect(parte).toBeVisible();
    await page.getByTestId("senda-parte-cerrar").click();
    await expect(parte).toHaveCount(0);
    expect((await leerGuardado(page)).reliquias).toContain(obtenida.reliquiaId);
  });

  test("TC-952 [alternativo] si del cofre sale la maldición, el parte lo dice en rojo con su nombre y Escape lo cierra", async ({
    page,
    evidencia,
  }) => {
    const { run, eventos } = anteElCofre(true);
    const obtenida = eventos.find((e) => e.tipo === "reliquiaObtenida");
    if (obtenida?.tipo !== "reliquiaObtenida") throw new Error("sin maldición");
    expect(obtenida.clase).toBe("maldicion");
    const def = config.reliquias.lista.find((x) => x.id === obtenida.reliquiaId);
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-opcion-abrir").click();
    const parte = page.getByTestId("senda-parte");
    await expect(parte).toHaveAttribute("data-modo", "leer");
    await expect(parte.locator('[data-clase="azar"]')).toHaveText(
      "La suerte decidió: salió «una maldición al azar» (tenía un 30 % de probabilidad).",
    );
    const maldicion = linea(page, `reliquia-${obtenida.reliquiaId}`);
    await expect(maldicion).toContainText(`Maldición recibida: ${def?.name}`);
    await expect(maldicion).toHaveAttribute("data-tono", "malo");
    await ancladoBajoLaCabecera(page);
    await evidencia(page, "sale-la-maldicion");
    await page.keyboard.press("Escape");
    await expect(parte).toHaveCount(0);
  });

  test("TC-953 al cruzar un alba el parte dice «Nuevo día, los enemigos son más poderosos» y hay que leerlo", async ({
    page,
    evidencia,
  }) => {
    const T = config.reloj.tramosPorFranja;
    const run = conPrimeraParada("campamento", sinMalosEncuentros(enMapaA(4 * T - 1)));
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    expect(l.riesgo).toBe(0);
    const r = resultado(run, { type: "elegirParada", paradaId: l.paradaId });
    expect(r.eventos.some((e) => e.tipo === "diaCerrado")).toBe(true);
    await inyectar(page, run);
    await continuar(page);
    await evidencia(page, "ultimo-tramo-de-la-noche");
    await marcharA(page, l.paradaId);
    const parte = page.getByTestId("senda-parte");
    await expect(parte).toHaveAttribute("data-modo", "leer");
    expect(TEXTO_NUEVO_DIA).toBe("Nuevo día, los enemigos son más poderosos");
    await expect(linea(page, "nuevo-dia")).toHaveText(TEXTO_NUEVO_DIA);
    await expect(linea(page, "dia-cerrado-1")).toContainText(
      "El día 1 terminó con 0 batallas ganadas",
    );
    await expect(linea(page, "franja")).toContainText("de noche a alba");
    await expect(page.getByTestId("senda-dia-cerrado")).toHaveAttribute("data-perfecto", "false");
    await expect(page.getByTestId("senda-reloj")).toHaveAttribute("data-dia", "2");
    await ancladoBajoLaCabecera(page);
    await evidencia(page, "nuevo-dia");
    await page.getByTestId("senda-parte-cerrar").click();
    await expect(parte).toHaveCount(0);
  });

  test("TC-954 [alternativo] una marcha que vence el plazo y empieza la vigilia lo avisa en un parte que hay que leer", async ({
    page,
    evidencia,
  }) => {
    const plazo = config.reloj.plazo;
    const base0 = conPrimeraParada("campamento", sinMalosEncuentros(nueva()));
    // Ola 7: con el plazo de la senda larga (día 9), los días anteriores se dan por cerrados para que la marcha no
    // cierre ocho días de golpe y el parte solo hable del plazo y de la vigilia.
    const dia = Math.floor(plazo / (4 * config.reloj.tramosPorFranja)) + 1;
    const run: RunState = {
      ...base0,
      reloj: plazo,
      ultimaAcampada: plazo - config.reloj.vigilia.tramos,
      diaEnCurso: { dia, batallas: 0, bajas: 0 },
      diasCerrados: dia - 1,
    };
    const l = arrivals(ctx, run)[0];
    if (!l) throw new Error("sin llegada");
    const r = resultado(run, { type: "elegirParada", paradaId: l.paradaId });
    expect(r.eventos.some((e) => e.tipo === "plazoVencido")).toBe(true);
    expect(r.eventos.some((e) => e.tipo === "vigiliaIniciada")).toBe(true);
    await inyectar(page, run);
    await continuar(page);
    await marcharA(page, l.paradaId);
    if (l.riesgo > 0) await page.getByTestId("senda-marcha-noche-confirmar").click();
    const parte = page.getByTestId("senda-parte");
    await expect(parte).toHaveAttribute("data-modo", "leer");
    await expect(linea(page, "plazo")).toContainText(
      "Plazo vencido: desde ahora los rivales traen refuerzos",
    );
    await expect(linea(page, "plazo")).toHaveAttribute("data-tono", "malo");
    await expect(linea(page, "vigilia-inicio")).toContainText(
      `más de ${config.reloj.vigilia.tramos} tramos sin acampar`,
    );
    await expect(page.getByTestId("senda-vigilia")).toBeVisible();
    await expect(page.getByTestId("senda-plazo")).toHaveAttribute("data-vencido", "true");
    await ancladoBajoLaCabecera(page);
    await evidencia(page, "plazo-vencido-y-vigilia");
  });

  test("TC-955 [alternativo] vadear el puente hiere a una unidad al azar: el parte dice a quién y sus PV antes → después", async ({
    page,
    evidencia,
  }) => {
    const run = anteEncuentro("puente_roto");
    const r = resultado(run, { type: "elegirOpcion", opcionId: "vadear" });
    const pv = r.eventos.find((e) => e.tipo === "pvCambiados");
    if (pv?.tipo !== "pvCambiados") throw new Error("nadie herido");
    const antes = run.compania.find((u) => u.key === pv.unidad);
    if (!antes) throw new Error("sin unidad");
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-opcion-vadear").click();
    const parte = page.getByTestId("senda-parte");
    await expect(parte).toHaveAttribute("data-modo", "leer");
    const l = linea(page, `pv-${pv.unidad}`);
    await expect(l).toContainText(`${antes.nombre}: PV ${antes.pv} → ${pv.pv} de `);
    await expect(l).toContainText(`(−${antes.pv - pv.pv} por la herida)`);
    await expect(l).toHaveAttribute("data-unidad", pv.unidad);
    await expect(l).toHaveAttribute("data-tono", "malo");
    await ancladoBajoLaCabecera(page);
    await evidencia(page, "herida-de-quien-y-cuanto");
    await page.getByTestId("senda-parte-cerrar").click();
    expect((await leerGuardado(page)).compania.find((u) => u.key === pv.unidad)?.pv).toBe(pv.pv);
  });
});

test.describe("A-04 consecuencias de la batalla a la vista", () => {
  test("TC-956 tras una victoria, las provisiones salen desglosadas y a la vista junto al botín, sin abrir ningún desplegable", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada);
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const g = await leerGuardado(page);
    const rec = g.cronica.findLast((e) => e.tipo === "recompensaBatalla");
    const prov = g.cronica.findLast(
      (e) => e.tipo === "provisionesCambiadas" && e.causa === "batalla",
    );
    if (rec?.tipo !== "recompensaBatalla" || prov?.tipo !== "provisionesCambiadas")
      throw new Error("sin recompensa en la crónica");
    expect(rec.base + rec.rapidez + rec.reliquias + rec.nocturno).toBe(rec.total);
    expect(prov.cantidad).toBe(rec.total);
    // El botín está en la misma pantalla y el informe detallado sigue plegado; las consecuencias, a la vista.
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    await expect(page.getByTestId("senda-tras-informe")).not.toHaveAttribute("open", /.*/);
    const lista = page.getByTestId("senda-tras-consecuencias");
    await expect(lista).toBeVisible();
    expect(
      await lista.evaluate((el) => el.closest("details") === null),
      "las consecuencias no van dentro de un desplegable",
    ).toBe(true);
    await expect(lista).toHaveAttribute("data-recompensa-total", String(rec.total));
    await expect(lista).toHaveAttribute("data-recompensa-base", String(rec.base));
    await expect(lista).toHaveAttribute("data-recompensa-rapidez", String(rec.rapidez));
    const partes = desgloseRecompensa(config, rec);
    const linea0 = page.getByTestId("senda-tras-provisiones");
    await expect(linea0).toBeVisible();
    await expect(linea0).toContainText(`Provisiones +${rec.total} (ahora ${prov.provisiones}): `);
    for (const p of partes) await expect(linea0).toContainText(p.etiqueta);
    await expect(linea0).toContainText(`batalla +${config.economia.batalla}`);
    await linea0.scrollIntoViewIfNeeded();
    await evidencia(page, "provisiones-desglosadas-a-la-vista");
  });

  test("TC-957 [alternativo] de noche el desglose suma el botín nocturno, y en modo clásico la caída se ve sin desplegar nada", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(300_000);
    const b = batallaTerminada(
      (r) => r.ganada && r.caidas.length > 0,
      (r) => r,
      (seed) => deNoche(enModo(true, seed)),
    );
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const g = await leerGuardado(page);
    const rec = g.cronica.findLast((e) => e.tipo === "recompensaBatalla");
    if (rec?.tipo !== "recompensaBatalla") throw new Error("sin recompensa");
    expect(rec.nocturno).toBeGreaterThan(0);
    const lista = page.getByTestId("senda-tras-consecuencias");
    await expect(lista).toHaveAttribute("data-recompensa-nocturno", String(rec.nocturno));
    await expect(page.getByTestId("senda-tras-provisiones")).toContainText(
      `botín nocturno +${rec.nocturno}`,
    );
    const caida = page.locator('[data-testid^="senda-tras-caida-"]').first();
    await expect(caida).toBeVisible();
    await expect(caida).toContainText("cayó y vuelve con");
    await expect(caida).toHaveAttribute("data-tono", "malo");
    expect(await caida.evaluate((el) => el.closest("details") === null)).toBe(true);
    await caida.scrollIntoViewIfNeeded();
    await evidencia(page, "botin-nocturno-y-caida-a-la-vista");
  });
});

/** Senda cuya primera parada, convertida en batalla, tiene (o no) modificador sorteado. */
function conModificador(quiere: boolean): { run: RunState; paradaId: string; id: string | null } {
  for (let seed = SEMILLA; seed < SEMILLA + 2000; seed++) {
    const run = conPrimeraParada("batalla", nueva(seed));
    const l = arrivals(ctx, run)[0];
    if (l && (l.modificador !== null) === quiere)
      return { run, paradaId: l.paradaId, id: l.modificador };
  }
  throw new Error("ninguna semilla cumple");
}

test.describe("A-06 modificador de batalla visible", () => {
  test("TC-958 el modificador se ve con nombre y efecto en el detalle de la parada, en el despliegue (fuera del desplegable) y en la cabecera de la batalla", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    const { run, paradaId, id } = conModificador(true);
    const mod = config.modificadores.find((m) => m.id === id);
    if (!mod) throw new Error("sin modificador");
    await inyectar(page, run);
    await continuar(page);
    await elegirParada(page, paradaId);
    const enMapa = page.getByTestId("senda-detalle-modificador");
    await expect(enMapa).toBeVisible();
    await expect(enMapa).toHaveAttribute("data-modificador", mod.id);
    await expect(enMapa).toContainText(mod.name);
    await expect(enMapa).toContainText(mod.description);
    expect(await enMapa.evaluate((el) => el.closest("details") === null)).toBe(true);
    expect(await dentro(enMapa)).toBe(true);
    await evidencia(page, "modificador-en-el-mapa");
    await page.getByTestId("senda-marchar").click();
    const enDespliegue = page.getByTestId("senda-modificador-chip");
    await expect(enDespliegue).toBeVisible();
    await expect(enDespliegue).toContainText(mod.name);
    await expect(enDespliegue).toContainText(mod.description);
    expect(await enDespliegue.evaluate((el) => el.closest("details") === null)).toBe(true);
    await expect(page.getByTestId("senda-modificador")).toHaveAttribute("data-modificador", mod.id);
    // A-07: aviso previo de que el empate y la batalla atascada cuentan como derrota.
    await expect(page.getByTestId("senda-aviso-empate")).toContainText(
      "Un empate o una batalla sin vencedor también cuentan como derrota",
    );
    await evidencia(page, "modificador-en-el-despliegue");
    await page.getByTestId("senda-desplegar").click();
    const enBatalla = page.getByTestId("senda-batalla-modificador");
    await expect(enBatalla).toBeVisible(CARGA);
    await expect(enBatalla).toContainText(mod.name);
    await expect(enBatalla).toContainText(mod.description);
    await expect(page.getByTestId("senda-batalla-aviso-derrota")).toContainText(
      "Perder o empatar termina la senda",
    );
    await expect(page.getByTestId("tablero")).toBeVisible(CARGA);
    await evidencia(page, "modificador-en-la-cabecera-de-batalla");
  });

  test("TC-959 [alternativo] con un modificador fijado por un encuentro, la cabecera dice «Próxima batalla: X»; sin modificador no sale ningún chip", async ({
    page,
    evidencia,
  }) => {
    const barro = config.modificadores.find((m) => m.id === "barro");
    if (!barro) throw new Error("sin barro");
    const sin = conModificador(false);
    const fijado: RunState = { ...sin.run, modificadorSiguiente: barro.id };
    expect(arrivals(ctx, fijado)[0]?.modificador).toBe(barro.id);
    await inyectar(page, fijado);
    await continuar(page);
    const chip = page.getByTestId("senda-proxima-batalla-chip");
    await expect(chip).toBeVisible();
    await expect(chip).toContainText(`Próxima batalla: ${barro.name}`);
    await chip.hover();
    await expect(page.getByTestId("ayuda")).toContainText(barro.description);
    await evidencia(page, "proxima-batalla-en-la-cabecera");
    await elegirParada(page, sin.paradaId);
    await expect(page.getByTestId("senda-detalle-modificador")).toContainText(barro.name);
    await expect(page.getByTestId("senda-detalle-modificador")).toContainText(barro.description);
    await evidencia(page, "modificador-fijado-en-el-detalle");
    // Sin modificador: ni chip en la cabecera ni en el detalle, y el despliegue lo dice.
    await page.evaluate(() => window.localStorage.clear());
    const page2 = await page.context().newPage();
    await inyectar(page2, sin.run);
    await continuar(page2);
    await expect(page2.getByTestId("senda-proxima-batalla")).toHaveCount(0);
    await elegirParada(page2, sin.paradaId);
    await expect(page2.getByTestId("senda-detalle-rival")).toBeVisible();
    await expect(page2.getByTestId("senda-detalle-modificador")).toHaveCount(0);
    await page2.getByTestId("senda-marchar").click();
    await expect(page2.getByTestId("senda-modificador")).toHaveAttribute("data-modificador", "");
    await expect(page2.getByTestId("senda-modificador")).toContainText(
      "Sin modificador de batalla",
    );
    await expect(page2.getByTestId("senda-modificador-chip")).toHaveCount(0);
    await evidencia(page2, "sin-modificador");
  });
});

test.describe("A-07 derrota explicada", () => {
  test("TC-960 al perder, el fin de batalla dice ante quién y dónde termina la senda, y el fin de la senda no repite «Derrota»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    // Ola 7 (DEC-125): las primeras batallas de la senda larga son más fáciles; se busca la derrota con la compañía
    // malherida (1 PV), como en `derrotaSegura`.
    const b = batallaTerminada(
      (r) => !r.ganada,
      (r) => ({ ...r, compania: r.compania.map((u) => ({ ...u, pv: 1 })) }),
    );
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    const g = await leerGuardado(page);
    expect(g.resultado).toBe("derrota");
    const d = explicacionDerrota(g);
    if (!d) throw new Error("sin explicación");
    expect(d.motivo).toBe("derrota");
    expect(d.texto).toBe(
      `La senda termina aquí: caíste ante ${d.rival} en la etapa ${d.etapa} del acto ${d.acto}.`,
    );
    await expect(page.getByTestId("senda-tras")).toHaveAttribute("data-ganada", "false");
    await expect(page.getByTestId("senda-tras-titulo")).toContainText("Derrota");
    const aviso = page.getByTestId("senda-tras-derrota");
    await expect(aviso).toHaveText(d.texto);
    await expect(aviso).toHaveAttribute("data-motivo", "derrota");
    expect(await dentro(aviso)).toBe(true);
    await evidencia(page, "fin-de-batalla-de-la-senda");
    await page.getByTestId("senda-tras-continuar").click();
    const fin = page.getByTestId("senda-fin");
    await expect(fin).toHaveAttribute("data-resultado", "derrota");
    const titulo = fin.locator(".cf-titulo h2");
    await expect(titulo).toContainText("La senda termina aquí");
    await expect(page.getByTestId("senda-fin-resultado")).toHaveText(
      `Derrota: caíste ante ${d.rival} en la etapa ${d.etapa} del acto ${d.acto}.`,
    );
    expect((await titulo.innerText()).match(/Derrota/g)?.length).toBe(1);
    await evidencia(page, "fin-de-la-senda-explicado");
  });

  test("TC-961 [alternativo] un empate cuenta como derrota: el fin de batalla y el fin de la senda lo dicen", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada(() => true);
    // El registro de la batalla, con su final cambiado a «sin vencedor» (un empate del núcleo de reglas).
    const registro = JSON.parse(b.registro) as { eventos: { type: string; winner?: unknown }[] };
    const fin = registro.eventos.findLast((e) => e.type === "MatchEnded");
    if (!fin) throw new Error("la batalla no terminó");
    fin.winner = null;
    await inyectarBatalla(page, { run: b.run, registro: JSON.stringify(registro) });
    await continuar(page);
    await aTras(page);
    const g = await leerGuardado(page);
    expect(g.resultado).toBe("derrota");
    const d = explicacionDerrota(g);
    if (!d) throw new Error("sin explicación");
    expect(d.motivo).toBe("empate");
    await expect(page.getByTestId("senda-tras-titulo")).toContainText(
      "Empate: cuenta como derrota",
    );
    const aviso = page.getByTestId("senda-tras-derrota");
    await expect(aviso).toHaveAttribute("data-motivo", "empate");
    await expect(aviso).toContainText(
      `La senda termina aquí: empataste con ${d.rival} en la etapa ${d.etapa} del acto ${d.acto}.`,
    );
    await expect(page.getByTestId("senda-tras-derrota-nota")).toContainText(
      "un empate termina la senda igual que una derrota",
    );
    await evidencia(page, "empate-cuenta-como-derrota");
    await page.getByTestId("senda-tras-continuar").click();
    await expect(page.getByTestId("senda-fin")).toHaveAttribute("data-resultado", "derrota");
    await expect(page.getByTestId("senda-fin-resultado")).toHaveAttribute("data-motivo", "empate");
    await expect(page.getByTestId("senda-fin-resultado")).toContainText(
      `Empate, que cuenta como derrota: empataste con ${d.rival} en la etapa ${d.etapa} del acto ${d.acto}.`,
    );
    await evidencia(page, "fin-de-la-senda-por-empate");
  });
});

test.describe("A-10 ayuda con las cifras reales", () => {
  test("TC-962 la leyenda de la senda cita las cifras de la configuración (15 UT por tramo) y, con una reliquia de tiempo, las efectivas", async ({
    page,
    evidencia,
  }) => {
    const run = nueva();
    const c = { config, utPorTramo: utPerStretch(ctx, run) };
    expect(c.utPorTramo).toBe(config.reloj.utPorTramo);
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("leyenda-abrir").click();
    const leyenda = page.getByTestId("leyenda");
    await expect(leyenda).toBeVisible();
    for (const id of [
      "ui.tiempo.ut",
      "ui.tiempo.tramo",
      "ui.tiempo.vigilia",
      "ui.recurso.cicatriz",
    ]) {
      await expect(page.getByTestId(`leyenda-${id}`)).toContainText(ayudaDe(id, c).texto);
    }
    await expect(page.getByTestId("leyenda-ui.tiempo.ut")).toContainText(
      `Cada ${config.reloj.utPorTramo} UT de batalla gastan un tramo`,
    );
    await expect(leyenda).not.toContainText("Cada 10 UT");
    await expect(leyenda).not.toContainText("la tercera es la muerte");
    await page.getByTestId("leyenda-ui.tiempo.ut").scrollIntoViewIfNeeded();
    await evidencia(page, "leyenda-con-las-cifras-de-la-configuracion");
    // [alternativo] El «Reloj del coloso» cambia las UT por tramo: la ayuda cita las efectivas, no las de fábrica.
    const reliquia = config.reliquias.lista.find((r) =>
      r.efectos.some((e) => e.kind === "utPorTramo"),
    );
    if (!reliquia) throw new Error("sin reliquia de tiempo");
    const con: RunState = { ...run, reliquias: [reliquia.id] };
    const efectivas = utPerStretch(ctx, con);
    expect(efectivas).not.toBe(config.reloj.utPorTramo);
    const page2 = await page.context().newPage();
    await page.evaluate(() => window.localStorage.clear());
    await inyectar(page2, con);
    await continuar(page2);
    await page2.getByTestId("leyenda-abrir").click();
    await expect(page2.getByTestId("leyenda-ui.tiempo.ut")).toContainText(
      `Cada ${efectivas} UT de batalla gastan un tramo`,
    );
    await page2.getByTestId("leyenda-ui.tiempo.ut").scrollIntoViewIfNeeded();
    await evidencia(page2, "con-reliquia-de-tiempo");
  });
});

/** Senda en un campamento con provisiones de sobra y la primera unidad a `exp` de Experiencia. */
function enCampamento(exp: number): RunState {
  const b = nueva();
  const u = b.compania[0];
  if (!u) throw new Error("sin compañía");
  return enParada("campamento", {
    ...b,
    provisiones: 100,
    compania: b.compania.map((x) => (x.key === u.key ? { ...x, experiencia: exp } : x)),
  });
}

/** Texto de la experiencia final que da el núcleo para esa unidad en esa acción. */
function experienciaDe(run: RunState, action: Parameters<typeof applyAction>[2], key: string) {
  const p = previewExperience(ctx, run, action);
  const x = p.ok ? p.unidades.find((u) => u.unidad === key) : undefined;
  if (!x) throw new Error("sin previsión");
  return { p: x, texto: textoExperienciaFinal(x) };
}

test.describe("P-04 experiencia final en las decisiones", () => {
  const t = config.descansos.campamento.entrenar;
  const umbral = config.experiencia.umbrales["2"] ?? 0;

  test("TC-963 al entrenar en el campamento, cada mini enseña «acumulada + ganada → total/umbral»; la que llega al umbral, «¡Ascenso a rango 2!», y asciende", async ({
    page,
    evidencia,
  }) => {
    const run = enCampamento(umbral - t.experiencia);
    const [u1, u2] = run.compania;
    if (!u1 || !u2) throw new Error("sin compañía");
    const a1 = { type: "campamento", accion: "entrenar", unidad: u1.key } as const;
    const e1 = experienciaDe(run, a1, u1.key);
    const e2 = experienciaDe(run, { ...a1, unidad: u2.key }, u2.key);
    expect(e1.texto).toBe(
      `${umbral - t.experiencia} + ${t.experiencia} → ${umbral}/${umbral} · ¡Ascenso a rango 2!`,
    );
    expect(e2.p.asciende).toBe(false);
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-campamento-entrenar").click();
    const f1 = page.getByTestId(`senda-campamento-entrenar-unidad-exp-final-${u1.key}`);
    const f2 = page.getByTestId(`senda-campamento-entrenar-unidad-exp-final-${u2.key}`);
    await expect(f1).toContainText(e1.texto);
    await expect(f1).toHaveAttribute("data-asciende", "true");
    await expect(f1).toHaveAttribute("data-rango-nuevo", "2");
    await expect(f2).toContainText(e2.texto);
    await expect(f2).toHaveAttribute("data-asciende", "false");
    await f1.scrollIntoViewIfNeeded();
    expect(await dentro(f1)).toBe(true);
    await evidencia(page, "experiencia-final-de-cada-mini");
    await page.getByTestId(`senda-campamento-entrenar-unidad-${u1.key}`).click();
    // Lo previsto se cumple: la mini está en su ascenso a rango 2 y el parte lo cuenta.
    await expect(page.getByTestId("senda-juego")).toHaveAttribute("data-fase", "ascenso");
    const g = await leerGuardado(page);
    expect(g.compania.find((u) => u.key === u1.key)?.experiencia).toBe(e1.p.despues);
    expect(g.pendiente?.fase === "ascenso" && g.pendiente.rangoNuevo).toBe(2);
    await expect(linea(page, `experiencia-${u1.key}`)).toContainText(
      `Experiencia ${e1.p.antes} → ${e1.p.despues}/${umbral} (+${t.experiencia}) · ¡Ascenso a rango 2!`,
    );
    await evidencia(page, "asciende-como-se-anuncio");
  });

  test("TC-964 [alternativo] si no llega al umbral dice cuánto falta y no asciende; una opción de encuentro que da experiencia también lo enseña", async ({
    page,
    evidencia,
  }) => {
    const run = enCampamento(5);
    const u1 = run.compania[0];
    if (!u1) throw new Error("sin compañía");
    const a1 = { type: "campamento", accion: "entrenar", unidad: u1.key } as const;
    const e1 = experienciaDe(run, a1, u1.key);
    expect(e1.texto).toBe(
      `5 + ${t.experiencia} → ${5 + t.experiencia}/${umbral} · no asciende todavía (faltan ${umbral - 5 - t.experiencia})`,
    );
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-campamento-entrenar").click();
    const f1 = page.getByTestId(`senda-campamento-entrenar-unidad-exp-final-${u1.key}`);
    await expect(f1).toContainText(e1.texto);
    await expect(f1).toHaveAttribute("data-asciende", "false");
    await f1.scrollIntoViewIfNeeded();
    await evidencia(page, "no-asciende-todavia");
    await page.getByTestId(`senda-campamento-entrenar-unidad-${u1.key}`).click();
    await expect(page.getByTestId("senda-juego")).toHaveAttribute("data-fase", "mapa");
    const g = await leerGuardado(page);
    expect(g.compania.find((u) => u.key === u1.key)?.experiencia).toBe(e1.p.despues);
    expect(g.compania.find((u) => u.key === u1.key)?.rank).toBe(u1.rank);
    // Encuentro «Entrenamiento al alba»: la opción con coste que da experiencia enseña lo mismo por cada mini.
    const enc = anteEncuentro("entrenamiento_alba", (r) => ({ ...r, provisiones: 100 }));
    const k = enc.compania[0]?.key ?? "";
    const e = experienciaDe(enc, { type: "elegirOpcion", opcionId: "entrenar", unidad: k }, k);
    const page2 = await page.context().newPage();
    await page.evaluate(() => window.localStorage.clear());
    await inyectar(page2, enc);
    await continuar(page2);
    await page2.getByTestId("senda-opcion-entrenar").click();
    const f = page2.getByTestId(`senda-opcion-entrenar-unidad-exp-final-${k}`);
    await expect(f).toContainText(e.texto);
    await expect(f).toContainText(`0 + 10 → 10/${umbral}`);
    await f.scrollIntoViewIfNeeded();
    await evidencia(page2, "experiencia-final-en-un-encuentro");
  });
});
