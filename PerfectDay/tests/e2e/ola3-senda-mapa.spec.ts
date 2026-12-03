// Ola 3, carril C (R1): mapa del acto, cabecera con el reloj de la senda, descansos, avisos del reloj y
// abandono (DEC-054, DEC-065, DEC-060; HU-042, HU-045, HU-046). Lo esperado se lee del núcleo. v2 (ESP-012):
// reloj en franjas y tramos (sin arco de 24 horas) y refuerzos del plazo en unidades.
import {
  arrivals,
  awakeStretches,
  clockParts,
  deadline,
  deadlineReinforcements,
  restOptions,
  type Franja,
  type RunState,
} from "../../packages/senda/src/index";
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import {
  aplicar,
  CLAVE_SENDA,
  continuar,
  deNoche,
  elegirParada,
  enVigilia,
  inyectar,
  leerGuardado,
  marcharA,
  nueva,
  plazoVencido,
  reemplazar,
  sendaCtx,
  sinDesplazamientoHorizontal,
  sinMalosEncuentros,
  victoriaSegura,
} from "./senda-fixtures";
import { iaPorMi } from "./ajustes";

const CARGA = { timeout: 30_000 };

const FRANJA: Readonly<Record<Franja, string>> = {
  alba: "Alba",
  dia: "Día",
  ocaso: "Ocaso",
  noche: "Noche",
};

/** La cabecera muestra el día, la franja y el tramo de `reloj` según clockParts, y el reloj de tramos los marca. */
async function cabeceraEn(page: Page, reloj: number): Promise<void> {
  const config = sendaCtx().config;
  const { dia, franja, tramo, tramosFranja } = clockParts(config, reloj);
  const r = page.getByTestId("senda-reloj");
  await expect(r).toHaveAttribute("data-reloj", String(reloj));
  await expect(r).toHaveAttribute("data-dia", String(dia));
  await expect(r).toHaveAttribute("data-franja", franja);
  await expect(r).toHaveAttribute("data-tramo", String(tramo));
  await expect(r).toHaveText(`Día ${dia} · ${FRANJA[franja]} · tramo ${tramo}`);
  const tramos = page.getByTestId("senda-cabecera").getByTestId("reloj-tramos");
  await expect(tramos.getByTestId(`reloj-franja-${franja}`)).toHaveAttribute(
    "data-estado",
    "actual",
  );
  await expect(tramos.locator('[data-testid^="reloj-tramo-"]')).toHaveCount(tramosFranja);
  await expect(tramos.getByTestId(`reloj-tramo-${tramo}`)).toHaveAttribute("data-estado", "actual");
  if (tramo > 1)
    await expect(tramos.getByTestId("reloj-tramo-1")).toHaveAttribute("data-estado", "gastado");
  if (tramo < tramosFranja)
    await expect(tramos.getByTestId(`reloj-tramo-${tramosFranja}`)).toHaveAttribute(
      "data-estado",
      "queda",
    );
}

/** Una compañía con heridas para que los descansos curen algo. */
function herida(base: RunState = nueva()): RunState {
  return {
    ...base,
    compania: base.compania.map((u) => ({ ...u, pv: Math.max(1, Math.floor(u.pv / 3)) })),
  };
}

test.describe("La Senda: mapa, reloj y descansos", () => {
  test("TC-461 mapa del acto: solo la parada elegible se pulsa y enseña la llegada de arrivals()", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const run = nueva();
    const llegadas = arrivals(ctx, run);
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await expect(page.getByTestId("senda-acto")).toHaveText(ctx.config.actos[0]?.name ?? "");
    await evidencia(page, "mapa-del-acto");

    // R2: el mapa enseña el acto en curso (el primero); las paradas de los otros actos no se pintan.
    const elegibles = new Set(llegadas.map((l) => l.paradaId));
    for (const [id, parada] of Object.entries(run.paradas)) {
      const b = page.getByTestId(`senda-nodo-${id}`);
      if (parada.acto !== 1) await expect(b).toHaveCount(0);
      else if (elegibles.has(id)) await expect(b).toHaveAttribute("data-estado", "elegible");
      else await expect(b).not.toHaveAttribute("data-estado", "elegible");
    }
    for (const l of llegadas) {
      await elegirParada(page, l.paradaId);
      const ll = page.getByTestId(`senda-llegada-${l.paradaId}`);
      await expect(ll).toHaveAttribute("data-tramos", String(l.tramos));
      await expect(ll).toHaveAttribute("data-reloj", String(l.reloj));
      await expect(ll).toHaveAttribute("data-franja", l.franja);
      await expect(ll).toHaveAttribute("data-luz", l.luz);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await evidencia(page, "mapa-en-390");

    const destino = llegadas[0];
    if (!destino) throw new Error("sin llegadas");
    await marcharA(page, destino.paradaId);
    const desp = page.getByTestId("senda-despliegue");
    await expect(desp).toHaveAttribute("data-parada", destino.paradaId);
    await expect(desp).toHaveAttribute("data-luz", destino.luz);
    const guardado = await leerGuardado(page);
    expect(guardado.reloj).toBe(destino.reloj);
    const p = guardado.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${guardado.fase}`);
    await expect(page.getByTestId("senda-rival")).toContainText(p.rival.name);
    await expect(page.getByTestId("senda-rival-unidades").locator("li")).toHaveCount(
      p.rival.asaltos[p.asalto - 1]?.units.length ?? -1,
    );
    expect(await sinDesplazamientoHorizontal(page)).toBe(true);
    await evidencia(page, "antes-de-la-batalla-en-390");
  });

  test("TC-465 la cabecera da el día, la franja y el tramo de clockParts tras una marcha y tras una batalla, y la franja de noche", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    const ctx = sendaCtx();
    const run = victoriaSegura();
    // Se inyecta la senda en el mapa: la marcha se hace en la interfaz y la victoria segura se fija después.
    const enMapa = nueva();
    await inyectar(page, enMapa);
    await continuar(page);
    await cabeceraEn(page, enMapa.reloj);
    await expect(page.getByTestId("senda-plazo")).toHaveAttribute(
      "data-tramos",
      String(deadline(ctx, enMapa) - enMapa.reloj),
    );
    await expect(page.getByTestId("senda-despierto")).toHaveAttribute(
      "data-tramos",
      String(awakeStretches(enMapa)),
    );
    await evidencia(page, "cabecera-al-empezar");

    const destino = arrivals(ctx, enMapa)[0];
    if (!destino) throw new Error("sin llegadas");
    await marcharA(page, destino.paradaId);
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    await cabeceraEn(page, (await leerGuardado(page)).reloj);
    await evidencia(page, "cabecera-tras-la-marcha");

    // Batalla: guardado de victoria segura, desplegar y que la IA juegue por mí.
    await reemplazar(page, run);
    await continuar(page);
    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await iaPorMi(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
    await page.getByTestId("nueva-partida").click();
    await expect(page.getByTestId("senda-tras")).toBeVisible();
    const tras = await leerGuardado(page);
    expect(tras.reloj).toBeGreaterThan(run.reloj);
    await cabeceraEn(page, tras.reloj);
    await evidencia(page, "cabecera-tras-la-batalla");

    // De noche: la franja «noche» es la actual y las otras tres ya han pasado.
    const noche = deNoche();
    await reemplazar(page, noche);
    await continuar(page);
    await cabeceraEn(page, noche.reloj);
    for (const f of ["alba", "dia", "ocaso"] as const)
      await expect(
        page.getByTestId("senda-cabecera").getByTestId(`reloj-franja-${f}`),
      ).toHaveAttribute("data-estado", "pasada");
    await expect(page.getByTestId("senda-franja")).toHaveAttribute("data-franja", "noche");
    await expect(page.getByTestId("senda-franja")).toContainText("noche");
    await expect(page.getByTestId("senda-mapa")).toHaveAttribute("data-franja", "noche");
    await evidencia(page, "cabecera-de-noche");
  });

  test("TC-466 acampar hasta el alba deja el reloj, los PV y las provisiones que anunciaba y gasta el descanso del tramo", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // R2: acampar al raso tiene riesgo de mal encuentro; con el tope del acto alcanzado no se sortea.
    const run = sinMalosEncuentros(herida());
    const opcion = restOptions(ctx, run).find((o) => o.descanso === "acamparAlba");
    if (!opcion) throw new Error("sin acampada");
    const esperado = aplicar(run, { type: "descansar", descanso: "acamparAlba" });
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-descansar").click();
    const ficha = page.getByTestId("senda-descanso-ficha-acamparAlba");
    await expect(ficha).toHaveAttribute("data-hasta", String(opcion.hasta));
    await expect(ficha).toHaveAttribute("data-coste", String(opcion.coste.provisiones));
    await expect(ficha).toHaveAttribute("data-cura", String(opcion.cura));
    await expect(page.getByTestId("senda-descanso-ficha-alto")).toBeVisible();
    await expect(page.getByTestId("senda-descanso-ficha-acamparOcaso")).toBeVisible();
    await evidencia(page, "pantalla-de-descansar");

    await page.getByTestId("senda-descanso-acamparAlba").click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await cabeceraEn(page, opcion.hasta);
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      String(run.provisiones - opcion.coste.provisiones),
    );
    for (const u of esperado.compania) {
      await expect(page.getByTestId(`senda-unidad-${u.key}`)).toHaveAttribute(
        "data-pv",
        String(u.pv),
      );
      const antes = run.compania.find((x) => x.key === u.key)?.pv ?? 0;
      expect(u.pv).toBeGreaterThan(antes);
    }
    await expect(page.getByTestId("senda-descansar")).toBeDisabled();
    await expect(page.getByTestId("senda-descanso-usado")).toBeVisible();
    await evidencia(page, "mapa-tras-acampar-descanso-gastado");

    // En la parada siguiente el descanso vuelve a estar disponible.
    const destino = arrivals(ctx, esperado)[0];
    if (!destino) throw new Error("sin llegadas");
    await marcharA(page, destino.paradaId);
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    expect((await leerGuardado(page)).descansoUsado).toBe(false);
    await evidencia(page, "parada-siguiente");
  });

  test("TC-467 [alternativo] avisos del reloj: descanso sin provisiones, plazo vencido y vigilia", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    // Sin provisiones: el descanso se puede elegir y avisa de que no cura.
    const pobre = { ...herida(), provisiones: 0 };
    await inyectar(page, pobre);
    await continuar(page);
    await page.getByTestId("senda-descansar").click();
    for (const o of restOptions(ctx, pobre)) {
      await expect(page.getByTestId(`senda-descanso-sin-cura-${o.descanso}`)).toContainText(
        "sin provisiones: no cura",
      );
      await expect(page.getByTestId(`senda-descanso-${o.descanso}`)).toBeEnabled();
    }
    await evidencia(page, "descansos-sin-provisiones");
    const alto = restOptions(ctx, pobre).find((o) => o.descanso === "alto");
    await page.getByTestId("senda-descanso-alto").click();
    await cabeceraEn(page, alto?.hasta ?? 0);
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute("data-valor", "0");
    for (const u of pobre.compania)
      await expect(page.getByTestId(`senda-unidad-${u.key}`)).toHaveAttribute(
        "data-pv",
        String(u.pv),
      );
    await evidencia(page, "alto-sin-curar");

    // Plazo vencido: la cabecera lo dice con los refuerzos del núcleo y la pantalla previa avisa de ellos.
    const tarde = plazoVencido();
    const refuerzos = deadlineReinforcements(ctx, tarde);
    expect(refuerzos).toBeGreaterThan(0);
    await reemplazar(page, tarde);
    await continuar(page);
    const plazo = page.getByTestId("senda-plazo");
    await expect(plazo).toHaveAttribute("data-vencido", "true");
    await expect(plazo).toHaveAttribute("data-refuerzos", String(refuerzos));
    await expect(plazo).toContainText(
      `Plazo vencido: los rivales traen ${refuerzos} ${refuerzos === 1 ? "refuerzo" : "refuerzos"}`,
    );
    await evidencia(page, "plazo-vencido-en-la-cabecera");
    const destino = arrivals(ctx, tarde)[0];
    if (!destino) throw new Error("sin llegadas");
    await marcharA(page, destino.paradaId);
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    const g = await leerGuardado(page);
    const traen = g.pendiente?.fase === "despliegue" ? g.pendiente.rival.refuerzosPlazo : 0;
    expect(traen).toBeGreaterThan(0);
    const aviso = page.getByTestId("senda-aviso-recargo");
    await expect(aviso).toHaveAttribute("data-refuerzos", String(traen));
    await expect(aviso).toContainText(
      `el rival trae ${traen} ${traen === 1 ? "refuerzo" : "refuerzos"}`,
    );
    await evidencia(page, "aviso-de-recargo-antes-de-la-batalla");

    // Vigilia: la cabecera la muestra y cada unidad lleva la aflicción de la vigilia.
    const despierta = enVigilia();
    const afl = ctx.config.aflicciones.lista.find(
      (a) => a.id === ctx.config.reloj.vigilia.afliccion,
    );
    await reemplazar(page, despierta);
    await continuar(page);
    await expect(page.getByTestId("senda-vigilia")).toBeVisible();
    for (const u of despierta.compania)
      await expect(page.getByTestId(`senda-agotamiento-${u.key}`)).toContainText(afl?.name ?? "");
    await evidencia(page, "vigilia-con-agotamiento");
  });

  test("TC-472 [alternativo] abandonar pide confirmación: cancelar no cambia nada y confirmar termina la senda", async ({
    page,
    evidencia,
  }) => {
    const run = nueva();
    await inyectar(page, run);
    await continuar(page);
    const antes = await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA);
    await page.getByTestId("senda-abandonar").click();
    await expect(page.getByTestId("senda-abandonar-dialogo")).toBeVisible();
    await evidencia(page, "confirmacion-de-abandono");
    await page.getByTestId("senda-abandonar-cancelar").click();
    await expect(page.getByTestId("senda-abandonar-dialogo")).toHaveCount(0);
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBe(antes);
    await evidencia(page, "cancelado-sigue-en-el-mapa");

    await page.getByTestId("senda-abandonar").click();
    await page.getByTestId("senda-abandonar-confirmar").click();
    await expect(page.getByTestId("senda-fin")).toHaveAttribute("data-resultado", "abandono");
    await expect(page.getByTestId("senda-fin-resultado")).toContainText("abandonada");
    expect((await leerGuardado(page)).resultado).toBe("abandono");
    await evidencia(page, "fin-por-abandono");
  });
});
