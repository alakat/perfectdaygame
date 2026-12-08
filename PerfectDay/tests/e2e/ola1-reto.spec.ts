// Ola 1, carril B: reto diario (DEC-043), informe de batalla (DEC-044) y rivales con personalidad (DEC-045).
// Todo es local (LocalConnection): el reto de un día fijo (?dia=AAAA-MM-DD) es determinista, así que se sabe
// de antemano quién gana con «IA juega por mí» (lo comprueba también el test unitario TC-360).
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { iaPorMi } from "./ajustes";
import { profileById, simulate } from "../../packages/ai/src/index";
import {
  challengeArmies,
  challengeNumber,
  generateChallenge,
  utcDay,
} from "../../apps/client/src/game/dailyChallenge";
import { abrirReto } from "./portada";
import { sendaCtx } from "./senda-fixtures";

const CLAVE = "perfectday.reto.v1";

/**
 * DEC-096: quién gana el reto de un día depende del conjunto de reglas activo, así que los dos días del test se
 * buscan con el catálogo activo en vez de fijarlos: el primer par de días consecutivos en que con «IA juega por mí»
 * gana el jugador y al día siguiente gana el rival (misma simulación que el test unitario TC-360).
 */
function diasDelReto(): { victoria: string; derrota: string } {
  const { catalog, maps } = sendaCtx();
  const inicio = Date.UTC(2026, 10, 18);
  const dia = (k: number) => utcDay(new Date(inicio + k * 86_400_000));
  const gana = (day: string) => {
    const c = generateChallenge(catalog, maps, day);
    const map = maps.find((m) => m.id === c.mapId);
    if (!map) throw new Error("mapa del reto");
    return simulate(catalog, map, challengeArmies(catalog, map, c), c.seed, {
      evaluatorsBySide: { B: profileById(c.rivalProfile).evaluators },
    }).winner;
  };
  for (let k = 0; k < 19; k++) {
    if (gana(dia(k)) === "A" && gana(dia(k + 1)) === "B")
      return { victoria: dia(k), derrota: dia(k + 1) };
  }
  throw new Error("ningún par de días victoria y derrota en los 20 primeros retos");
}
const DIAS = diasDelReto();
const DIA_VICTORIA = DIAS.victoria; // gana el jugador
const DIA_DERROTA = DIAS.derrota; // el día siguiente: gana el rival
const NUM_VICTORIA = challengeNumber(DIA_VICTORIA) ?? 0;
const NUM_DERROTA = challengeNumber(DIA_DERROTA) ?? 0;
const RAPIDO = "anim=0&ia=0";
/** La primera carga de la partida (Phaser en diferido) puede tardar con la máquina ocupada. */
const CARGA = { timeout: 30_000 };

async function jugarHastaElFin(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", {
    timeout: 30_000,
  });
  await iaPorMi(page);
  await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
}

test.describe("DEC-043 reto diario", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("TC-365 reto diario desde la portada: victoria, puntuación, racha, texto copiado y portada «superado»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto(`/?dia=${DIA_VICTORIA}&${RAPIDO}`);
    await abrirReto(page); // DEC-094: la ventana del reto se abre con RETO DIARIO
    const portada = page.getByTestId("reto-portada");
    await expect(portada).toHaveAttribute("data-estado", "pendiente");
    await expect(portada).toHaveAttribute("data-numero", String(NUM_VICTORIA));
    await expect(page.getByTestId("reto-estado")).toContainText("Pendiente");
    await expect(page.getByTestId("reto-racha")).toHaveAttribute("data-racha", "0");
    await expect(page.getByTestId("reto-rival")).not.toBeEmpty();
    await evidencia(page, "portada-reto-pendiente");

    await page.getByTestId("reto-diario").click();
    await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "reto", CARGA);
    await expect(page.getByTestId("partida")).toHaveAttribute(
      "data-semilla",
      DIA_VICTORIA.replaceAll("-", ""),
    );
    await expect(page.getByTestId("reto-cabecera")).toContainText(`Reto diario #${NUM_VICTORIA}`);
    await expect(page.getByTestId("rival-actual")).toBeVisible();
    await evidencia(page, "reto-en-juego-con-rival-del-dia");

    await jugarHastaElFin(page);
    await expect(page.getByTestId("fin-partida")).toHaveAttribute("data-ganador", "A");
    const resultado = page.getByTestId("reto-resultado");
    await expect(resultado).toHaveAttribute("data-victoria", "true");
    await expect(resultado).toHaveAttribute("data-racha", "1");
    const puntos = Number(await resultado.getAttribute("data-puntos"));
    expect(puntos).toBeGreaterThanOrEqual(1150); // 1000 + al menos una superviviente
    await expect(page.getByTestId("reto-mejor")).toHaveText(String(puntos));
    const texto = await page.getByTestId("texto-reto").inputValue();
    expect(texto).toMatch(
      new RegExp(
        `^PerfectDay — Reto #${NUM_VICTORIA} · Victoria en \\d+ UT · [1-9]\\/\\d en pie · racha 1$`,
      ),
    );
    await expect(page.getByTestId("reto-sin-almacenamiento")).toHaveCount(0);
    await expect(page.getByTestId("informe-batalla")).toBeVisible();
    await evidencia(page, "fin-con-resultado-del-reto");

    await page.getByTestId("copiar-reto").click();
    await expect(page.getByTestId("reto-copiado")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(texto);
    await evidencia(page, "texto-copiado");

    const guardado = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE);
    expect(JSON.parse(guardado ?? "{}")).toMatchObject({
      streak: 1,
      lastWonDay: DIA_VICTORIA,
      days: { [DIA_VICTORIA]: { won: true, score: puntos } },
    });

    await page.getByTestId("nueva-partida").click();
    await abrirReto(page); // DEC-094: la ventana del reto se abre con RETO DIARIO
    await expect(page.getByTestId("reto-portada")).toHaveAttribute("data-estado", "superado");
    await expect(page.getByTestId("reto-estado")).toContainText(`mejor marca ${puntos} puntos`);
    await expect(page.getByTestId("reto-racha")).toHaveAttribute("data-racha", "1");
    await evidencia(page, "portada-reto-superado-con-marca");
  });

  test("TC-366 una derrota en el reto rompe la racha que venía de días anteriores", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.addInitScript(
      ([clave, dia]) => {
        if (window.localStorage.getItem(clave) === null) {
          window.localStorage.setItem(
            clave,
            JSON.stringify({
              version: 1,
              streak: 3,
              lastWonDay: dia,
              bestStreak: 3,
              days: { [dia]: { won: true, score: 1700, ut: 40, alive: 2, total: 3 } },
            }),
          );
        }
      },
      [CLAVE, DIA_VICTORIA] as const,
    );
    await page.goto(`/?dia=${DIA_DERROTA}&${RAPIDO}`);
    await abrirReto(page); // DEC-094: la ventana del reto se abre con RETO DIARIO
    await expect(page.getByTestId("reto-portada")).toHaveAttribute("data-estado", "pendiente");
    await expect(page.getByTestId("reto-racha")).toHaveAttribute("data-racha", "3");
    await evidencia(page, "portada-con-racha-de-3");

    await page.getByTestId("reto-diario").click();
    await jugarHastaElFin(page);
    await expect(page.getByTestId("fin-partida")).toHaveAttribute("data-ganador", "B");
    const resultado = page.getByTestId("reto-resultado");
    await expect(resultado).toHaveAttribute("data-victoria", "false");
    await expect(resultado).toHaveAttribute("data-racha", "0");
    expect(Number(await resultado.getAttribute("data-puntos"))).toBeLessThan(1000);
    expect(await page.getByTestId("texto-reto").inputValue()).toMatch(
      new RegExp(
        `^PerfectDay — Reto #${NUM_DERROTA} · Derrota en \\d+ UT · 0\\/\\d en pie · racha 0$`,
      ),
    );
    await evidencia(page, "derrota-racha-rota");

    await page.getByTestId("nueva-partida").click();
    await abrirReto(page); // DEC-094: la ventana del reto se abre con RETO DIARIO
    await expect(page.getByTestId("reto-portada")).toHaveAttribute("data-estado", "fallado");
    await expect(page.getByTestId("reto-estado")).toContainText("Sin superar");
    await expect(page.getByTestId("reto-racha")).toHaveAttribute("data-racha", "0");
    await expect(page.getByTestId("reto-racha")).toContainText("mejor racha: 3 días");
    await evidencia(page, "portada-sin-superar-racha-0");
  });

  test("TC-367 sin localStorage el reto se juega igual y avisa de que no guarda la marca", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("almacenamiento denegado", "SecurityError");
        },
      });
    });
    await page.goto(`/?dia=${DIA_VICTORIA}&${RAPIDO}`);
    await abrirReto(page); // DEC-094: la ventana del reto se abre con RETO DIARIO
    await expect(page.getByTestId("reto-portada")).toHaveAttribute("data-estado", "pendiente");
    await evidencia(page, "portada-sin-almacenamiento");
    await page.getByTestId("reto-diario").click();
    await jugarHastaElFin(page);
    const resultado = page.getByTestId("reto-resultado");
    await expect(resultado).toHaveAttribute("data-victoria", "true");
    await expect(resultado).toHaveAttribute("data-racha", "1");
    await expect(page.getByTestId("reto-sin-almacenamiento")).toBeVisible();
    await expect(page.getByTestId("texto-reto")).toHaveValue(
      new RegExp(`Reto #${NUM_VICTORIA} · Victoria`),
    );
    await evidencia(page, "fin-con-aviso-de-almacenamiento");
    // Nada se guardó: al volver, el reto sigue pendiente y la racha a cero.
    await page.getByTestId("nueva-partida").click();
    await abrirReto(page); // DEC-094: la ventana del reto se abre con RETO DIARIO
    await expect(page.getByTestId("reto-portada")).toHaveAttribute("data-estado", "pendiente");
    await expect(page.getByTestId("reto-racha")).toHaveAttribute("data-racha", "0");
    await evidencia(page, "portada-sigue-pendiente");
    expect(errores).toEqual([]);
  });

  test("TC-368 un día inválido en la URL juega el reto de hoy y lo avisa", async ({
    page,
    evidencia,
  }) => {
    const hoy = new Date().toISOString().slice(0, 10);
    await page.goto(`/?dia=2026-02-30&${RAPIDO}`);
    await abrirReto(page); // DEC-094: la ventana del reto se abre con RETO DIARIO
    await expect(page.getByTestId("reto-portada")).toHaveAttribute("data-dia", hoy);
    await expect(page.getByTestId("reto-dia-invalido")).toBeVisible();
    await evidencia(page, "portada-dia-invalido");

    await page.goto(`/?modo=reto&dia=ayer&${RAPIDO}`);
    await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "reto", CARGA);
    await expect(page.getByTestId("partida")).toHaveAttribute(
      "data-semilla",
      hoy.replaceAll("-", ""),
    );
    await expect(page.getByTestId("reto-cabecera")).toHaveAttribute("data-dia", hoy);
    await expect(page.getByTestId("reto-dia-invalido")).toBeVisible();
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", {
      timeout: 30_000,
    });
    await evidencia(page, "partida-del-reto-de-hoy-con-aviso");

    // Un día anterior al primer reto tampoco vale; uno válido no muestra aviso.
    await page.goto(`/?modo=reto&dia=2026-11-17&${RAPIDO}`);
    await expect(page.getByTestId("reto-dia-invalido")).toBeVisible(CARGA);
    await page.goto(`/?modo=reto&dia=${DIA_DERROTA}&${RAPIDO}`);
    await expect(page.getByTestId("reto-cabecera")).toHaveAttribute("data-dia", DIA_DERROTA, CARGA);
    await expect(page.getByTestId("reto-dia-invalido")).toHaveCount(0);
    await evidencia(page, "dia-valido-sin-aviso");
  });
});

test.describe("DEC-044 informe de batalla y DEC-045 rivales con personalidad", () => {
  test("TC-369 práctica con ?rival=cazadora: rival mostrado e informe de batalla con unidad más valiosa al terminar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto(`/?modo=practica&semilla=11&rival=cazadora&${RAPIDO}`);
    await expect(page.getByTestId("rival-actual")).toHaveAttribute(
      "data-perfil",
      "cazadora",
      CARGA,
    );
    await expect(page.getByTestId("rival-actual")).toHaveText("La Cazadora");
    await evidencia(page, "practica-contra-la-cazadora");
    await jugarHastaElFin(page);
    const fin = page.getByTestId("fin-partida");
    const ganador = (await fin.getAttribute("data-ganador")) ?? "";
    expect(["A", "B"]).toContain(ganador);
    // El informe es de todos los modos; el resultado del reto, solo del reto.
    await expect(page.getByTestId("reto-resultado")).toHaveCount(0);
    const informe = page.getByTestId("informe-batalla");
    await expect(informe).toBeVisible();
    await expect(informe.getByTestId("informe-unidad")).toHaveCount(10);
    await expect(informe.locator('[data-mvp="true"]')).toHaveCount(2);
    await expect(page.getByTestId(`mvp-${ganador}`)).not.toHaveText("nadie");
    for (const columna of ["Daño", "Recibido", "Bajas", "Curación", "Fallos"])
      await expect(informe.locator("thead")).toContainText(columna);
    // El daño infligido total no supera el recibido total (columnas 1 y 2 de cada fila).
    const filas = await informe
      .getByTestId("informe-unidad")
      .evaluateAll((trs) =>
        trs.map((tr) => [...tr.querySelectorAll("td")].map((td) => Number(td.textContent))),
      );
    const suma = (k: number) => filas.reduce((acc, f) => acc + (f[k] ?? 0), 0);
    expect(suma(0)).toBeGreaterThan(0);
    expect(suma(0)).toBeLessThanOrEqual(suma(1));
    expect(suma(2)).toBeGreaterThan(0);
    await evidencia(page, "informe-de-batalla");
    await page.getByTestId("nueva-partida").click();
    await expect(page.getByTestId("inicio")).toBeVisible();

    // Camino alternativo: un perfil desconocido no rompe nada; se juega contra la IA de siempre, sin cartel.
    await page.goto(`/?modo=practica&semilla=11&rival=inventado&${RAPIDO}`);
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", {
      timeout: 30_000,
    });
    await expect(page.getByTestId("rival-actual")).toHaveCount(0);
    await evidencia(page, "rival-desconocido-ia-de-siempre");
  });
});
