// Ola 3, carril C (R1): antes, durante y después de una batalla de La Senda, botín, ascenso y fin (DEC-054,
// DEC-065, DEC-059; HU-043, HU-044, HU-047). Victoria y derrota se fuerzan con guardados inyectados. v2
// (ESP-012): tramos de la batalla con battleStretches, medidor del tramo, Experiencia y plazas de despliegue.
import type { Page } from "@playwright/test";
import {
  applyAction,
  battleStretches,
  clockParts,
  runScore,
  slotAt,
  utPerStretch,
  type RunState,
} from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  elegirBotin,
  aplicar,
  continuar,
  deNoche,
  derrotaSegura,
  enBotin,
  inyectar,
  leerGuardado,
  marchar,
  nueva,
  sendaCtx,
  victoriaSegura,
} from "./senda-fixtures";
import { iaPorMi, enAjustes } from "./ajustes";

const CARGA = { timeout: 30_000 };

/** Despliega, marca «IA juega por mí» y espera al fin de la partida. */
async function jugarBatalla(page: Page): Promise<void> {
  await page.getByTestId("senda-desplegar").click();
  const fin = page.getByTestId("fin-partida");
  // R2: con los rivales v2 la IA puede ganar antes del primer turno propio (derrota segura): basta con que la
  // partida empiece a jugarse o termine.
  await expect(
    page
      .locator('[data-testid="turno"][data-mi-turno="true"], [data-testid="fin-partida"]')
      .first(),
  ).toBeVisible(CARGA);
  if (!(await fin.isVisible())) await iaPorMi(page).catch(() => undefined);
  await expect(fin).toBeVisible({ timeout: 150_000 });
}

/** Batalla nocturna en despliegue, con la primera unidad malherida (1 PV). */
function batallaNocturna(): RunState {
  const base = nueva();
  const noche = deNoche({
    ...base,
    compania: base.compania.map((u, i) => (i === 0 ? { ...u, pv: 1 } : u)),
  });
  const run = marchar(noche);
  if (run.pendiente?.fase !== "despliegue" || run.pendiente.luz !== "noche")
    throw new Error("la batalla no empieza de noche");
  return run;
}

test.describe("La Senda: batallas, botín y fin", () => {
  test("TC-462 victoria segura con «IA juega por mí»: medidor del tramo, «Continuar» y tras la batalla con los tramos de battleStretches", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const ctx = sendaCtx();
    const run = victoriaSegura();
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error("sin despliegue");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue")).toBeVisible();
    await evidencia(page, "antes-de-la-batalla");

    await page.getByTestId("senda-desplegar").click();
    const batalla = page.getByTestId("senda-batalla");
    await expect(batalla).toHaveAttribute("data-luz", p.luz);
    await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "senda", CARGA);
    const cab = page.getByTestId("senda-batalla-cabecera");
    await expect(cab).toHaveAttribute("data-reloj", String(p.reloj));
    // v2: cabecera con el reloj de tramos compacto, el rival y el medidor del tramo; sin equivalencia en minutos.
    await expect(cab).not.toContainText("1 UT =");
    await expect(cab.getByTestId("reloj-tramos")).toHaveAttribute("data-reloj", String(p.reloj));
    await expect(cab.getByTestId("senda-batalla-rival")).toContainText(p.rival.name);
    const medidor = cab.getByTestId("medidor-tramo");
    await expect(medidor).toHaveAttribute("data-ut-por-tramo", String(utPerStretch(ctx, run)));
    const franja = slotAt(ctx.config, p.reloj);
    await expect(page.getByTestId("senda-batalla").locator(".marco-tablero")).toHaveAttribute(
      "data-filete",
      `var(--pd-${franja})`,
    );
    // A-09 (DEC-100, ola 3): la zona de peligro está a la vista, fuera de «Ajustes».
    await expect(page.getByTestId("zona-peligro")).toBeVisible();
    await enAjustes(page, async (m) => {
      await expect(m.getByTestId("zona-peligro")).toHaveCount(0);
      await expect(m.getByTestId("pref-borrador")).toBeVisible();
    });
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await evidencia(page, "batalla-con-cabecera-de-la-senda");

    await iaPorMi(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
    await expect(page.getByTestId("fin-partida")).toHaveAttribute("data-ganador", "A");
    const seguir = page.getByTestId("nueva-partida");
    await expect(seguir).toHaveText("Continuar");
    // La senda ya está resuelta y guardada mientras se ve el fin de la partida.
    expect((await leerGuardado(page)).fase).toBe("botin");
    await evidencia(page, "fin-de-la-partida-con-continuar");

    await seguir.click();
    const tras = page.getByTestId("senda-tras");
    await expect(tras).toHaveAttribute("data-ganada", "true");
    const tiempo = page.getByTestId("senda-tras-tiempo");
    const ut = Number(await tiempo.getAttribute("data-ut"));
    const tramos = battleStretches(ctx, run, ut);
    await expect(tiempo).toHaveAttribute("data-tramos", String(tramos));
    await expect(tiempo).toHaveAttribute("data-reloj-antes", String(p.reloj));
    await expect(tiempo).toHaveAttribute("data-reloj-despues", String(p.reloj + tramos));
    const { dia, franja: franjaDespues, tramo } = clockParts(ctx.config, p.reloj + tramos);
    const reloj = page.getByTestId("senda-reloj");
    await expect(reloj).toHaveAttribute("data-dia", String(dia));
    await expect(reloj).toHaveAttribute("data-franja", franjaDespues);
    await expect(reloj).toHaveAttribute("data-tramo", String(tramo));
    // C2-07: el informe va en un desplegable, plegado junto al botín.
    await page.getByTestId("senda-tras-informe").locator("summary").click();
    await expect(page.getByTestId("informe-batalla")).toBeVisible();
    await evidencia(page, "tras-la-batalla");

    // C2-07: la Experiencia y el botín están en la misma pantalla.
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    await evidencia(page, "botin");
  });

  test("TC-463 [alternativo] derrota segura: fin de la senda con resultado y puntuación desglosada, y «Otra senda»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const ctx = sendaCtx();
    await inyectar(page, derrotaSegura());
    await continuar(page);
    await expect(page.getByTestId("senda-rival-unidades").locator("li")).toHaveCount(5);
    await evidencia(page, "antes-de-la-derrota");
    await jugarBatalla(page);
    await expect(page.getByTestId("fin-partida")).not.toHaveAttribute("data-ganador", "A");
    await evidencia(page, "fin-de-la-partida");
    await page.getByTestId("nueva-partida").click();
    await expect(page.getByTestId("senda-tras")).toHaveAttribute("data-ganada", "false");
    await page.getByTestId("senda-tras-continuar").click();

    const fin = page.getByTestId("senda-fin");
    await expect(fin).toHaveAttribute("data-resultado", "derrota");
    const final = await leerGuardado(page);
    expect(final.resultado).toBe("derrota");
    const score = runScore(ctx, final);
    for (const l of score.lineas) {
      const fila = page.getByTestId(`senda-puntos-${l.concepto}`);
      await expect(fila).toHaveAttribute("data-cantidad", String(l.cantidad));
      await expect(fila).toHaveAttribute("data-puntos", String(l.puntos));
    }
    await expect(page.getByTestId("senda-puntos-total")).toHaveAttribute(
      "data-total",
      String(score.total),
    );
    const { dia } = clockParts(ctx.config, final.reloj);
    await expect(page.getByTestId("senda-fin-reloj")).toContainText(`Terminó el día ${dia}`);
    await expect(page.getByTestId("senda-fin-reloj")).toContainText(
      `tramos de margen que puntúan: ${score.tramosDeMargen}`,
    );
    // Muerte permanente (el modo por defecto): el total ya va multiplicado y se enseña el multiplicador.
    if (score.multiplicador !== 1)
      await expect(page.getByTestId("senda-puntos-multiplicador")).toHaveAttribute(
        "data-multiplicador",
        String(score.multiplicador),
      );
    await expect(page.getByTestId("senda-abandonar")).toHaveCount(0);
    await evidencia(page, "fin-con-puntuacion");

    await page.getByTestId("senda-otra").click();
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    await expect(page.getByTestId("senda-continuar")).toHaveCount(0);
    await evidencia(page, "otra-senda");
  });

  test("TC-464 elegir un botín y asignar los puntos de ascenso cambian la cabecera y la compañía", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const umbral = ctx.config.experiencia.umbrales["2"];
    if (umbral === undefined) throw new Error("sin umbral de rango 2");
    const run = enBotin(umbral);
    const p = run.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    // La opción que cambia algo visible (provisiones o compañía), según el núcleo.
    const i = p.opciones.findIndex((o) => {
      if (!o.disponible) return false;
      const u = o.pideUnidad ? run.compania[0]?.key : undefined;
      const r = applyAction(ctx, run, {
        type: "elegirBotin",
        opcionId: o.id,
        ...(u ? { unidad: u } : {}),
      });
      return (
        r.ok &&
        (r.run.provisiones !== run.provisiones ||
          JSON.stringify(r.run.compania.map((x) => [x.pv, x.experiencia])) !==
            JSON.stringify(run.compania.map((x) => [x.pv, x.experiencia])))
      );
    });
    const opcion = p.opciones[i];
    if (!opcion) throw new Error("ninguna opción de botín cambia nada");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    const cabeceraAntes = await page.getByTestId("senda-cabecera").textContent();
    await evidencia(page, "botin");

    await elegirBotin(page, i, opcion.pideUnidad ? run.compania[0]?.key : undefined);
    const asc = page.getByTestId("senda-ascenso");
    await expect(asc).toBeVisible();
    expect(await page.getByTestId("senda-cabecera").textContent()).not.toBe(cabeceraAntes);
    const trasBotin = await leerGuardado(page);
    expect(trasBotin.fase).toBe("ascenso");
    await evidencia(page, "ascenso-tras-el-botin");

    // Se asignan todos los puntos (de esta unidad y de las que asciendan también).
    const u1 = run.compania[0]?.key ?? "u1";
    const attrsAntes = trasBotin.compania.find((u) => u.key === u1)?.attrs;
    let puntos = 0;
    for (let k = 0; k < 40 && (await asc.count()) > 0; k++) {
      // R2 (C2-06): pulsar una opción la selecciona y «Confirmar» la aplica.
      const boton = asc.locator("button[data-valor]").first();
      const valor = Number(await boton.getAttribute("data-valor"));
      const unidad = await asc.getAttribute("data-unidad");
      const punto = await asc.getAttribute("data-punto");
      await boton.click();
      await page.getByTestId("senda-ascenso-confirmar").click();
      if (unidad === u1) puntos += 1;
      // Tras cada punto la pantalla cambia (siguiente punto o fin del ascenso).
      await expect
        .poll(async () =>
          (await asc.count()) === 0
            ? "fin"
            : `${await asc.getAttribute("data-unidad")}/${await asc.getAttribute("data-punto")}`,
        )
        .not.toBe(`${unidad}/${punto}`);
      expect(valor).toBeGreaterThan(0);
    }
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await expect(page.getByTestId(`senda-unidad-${u1}`)).toHaveAttribute("data-rango", "2");
    const final = await leerGuardado(page);
    const attrsDespues = final.compania.find((u) => u.key === u1)?.attrs;
    const suma = (a: Record<string, number> | undefined) =>
      Object.values(a ?? {}).reduce((s, x) => s + x, 0);
    expect(suma(attrsDespues) - suma(attrsAntes)).toBe(puntos);
    await evidencia(page, "mapa-con-la-unidad-ascendida");
  });

  test("TC-468 batalla nocturna: la pantalla previa lista el ajuste de luz de cada unidad en los dos bandos y el tablero lleva data-luz=noche", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const run = batallaNocturna();
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error("sin despliegue");
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId("senda-despliegue")).toHaveAttribute("data-luz", "noche");
    await expect(page.getByTestId("senda-batalla-luz")).toContainText("noche");
    for (const u of run.compania) {
      const lista = p.ajustes[u.key] ?? [];
      const el = page.getByTestId(`senda-ajustes-${u.key}`);
      await expect(el).toHaveAttribute("data-ajustes", String(lista.length));
      for (const a of lista)
        await expect(el.locator(`[data-attr="${a.attr}"][data-delta="${a.delta}"]`)).toHaveCount(
          lista.filter((x) => x.attr === a.attr && x.delta === a.delta).length,
        );
    }
    for (const [i, lista] of p.ajustesRival.entries()) {
      const el = page.getByTestId(`senda-ajustes-rival-${i}`);
      await expect(el).toHaveAttribute("data-ajustes", String(lista.length));
    }
    const malherida = run.compania[0]?.key ?? "";
    expect(p.malheridas).toContain(malherida);
    // Ola 6 (A-16): con muerte permanente, caer es morir; la cicatriz es solo del modo clásico.
    await expect(page.getByTestId(`senda-aviso-cicatriz-${malherida}`)).toContainText(
      "si cae, muere",
    );
    await evidencia(page, "antes-de-la-batalla-nocturna");

    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("senda-batalla")).toHaveAttribute("data-luz", "noche");
    await expect(page.getByTestId("senda-batalla-cabecera")).toHaveAttribute("data-luz", "noche");
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    // El tinte es solo presentación: un filtro sobre el lienzo del tablero.
    const filtro = await page
      .getByTestId("senda-batalla")
      .locator(".columna-tablero canvas")
      .first()
      .evaluate((c) => getComputedStyle(c).filter);
    expect(filtro).not.toBe("none");
    await evidencia(page, "tablero-tenido-de-noche");
  });

  test("TC-469 [alternativo] una unidad con la luz en contra lo muestra destacado y sigue pudiendo desplegarse", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const run = batallaNocturna();
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error("sin despliegue");
    const contra = run.compania.find((u) =>
      (p.ajustes[u.key] ?? []).some((a) => a.causa === "afinidad" && a.delta < 0),
    );
    if (!contra) throw new Error("ninguna unidad tiene la luz en contra");
    const favor = run.compania.filter(
      (u) => !(p.ajustes[u.key] ?? []).some((a) => a.causa === "afinidad" && a.delta < 0),
    );
    await inyectar(page, run);
    await continuar(page);
    await expect(page.getByTestId(`senda-luz-desfavorable-${contra.key}`)).toBeVisible();
    await expect(page.getByTestId(`senda-luz-desfavorable-${contra.key}`)).toContainText(
      "Puedes desplegarla igual",
    );
    for (const u of favor)
      await expect(page.getByTestId(`senda-luz-desfavorable-${u.key}`)).toHaveCount(0);
    await evidencia(page, "aviso-de-luz-desfavorable");

    // Se despliega solo la unidad con la luz en contra (v2: hay menos plazas que unidades, así que primero se
    // sacan las demás y después se marca ella si no estaba en la propuesta).
    for (const u of run.compania)
      if (u.key !== contra.key) await page.getByTestId(`senda-desplegar-${u.key}`).uncheck();
    const c = page.getByTestId(`senda-desplegar-${contra.key}`);
    await expect(c).toBeEnabled();
    await c.check();
    await expect(c).toBeChecked();
    await expect(page.getByTestId("senda-despliegue-contador")).toHaveAttribute(
      "data-elegidas",
      "1",
    );
    await evidencia(page, "solo-la-unidad-desfavorecida");
    await page.getByTestId("senda-desplegar").click();
    await expect(page.getByTestId("senda-batalla")).toBeVisible();
    const g = await leerGuardado(page);
    expect(g.pendiente?.fase === "batalla" && g.pendiente.desplegadas).toEqual([contra.key]);
    await evidencia(page, "batalla-con-la-unidad-desfavorecida");
    // Comprobación cruzada con el núcleo: el mismo despliegue es legal.
    expect(aplicar(run, { type: "desplegar", unidades: [contra.key] }).fase).toBe("batalla");
  });
});
