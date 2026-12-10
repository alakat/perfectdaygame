// La Senda v2, carril C (R1, C1-07 y C1-08): tras la batalla (ESP-011 §5.8; HU-050 y HU-068; DEC-066, DEC-080) y
// medidor del tramo en la cabecera de la batalla (HU-049). Las batallas con muerte, caída o derrota se inyectan ya
// jugadas (`batallaTerminada`): el cliente retoma su registro, la resuelve y enseña el resultado.
import type { Page } from "@playwright/test";
import {
  battleSetup,
  battleStretches,
  playBattle,
  utPerStretch,
  type RunState,
} from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  batallaTerminada,
  conPrimeraParada,
  desplegarTodas,
  SEMILLA,
  elegirBotin,
  continuar,
  enBotin,
  enModo,
  enTramo,
  inyectar,
  inyectarBatalla,
  leerGuardado,
  marchar,
  nueva,
  sendaCtx,
} from "./senda-fixtures";
import { iaPorMi } from "./ajustes";

const CARGA = { timeout: 60_000 };

/** De la batalla retomada (ya terminada) a «Tras la batalla». */
async function aTras(page: Page): Promise<void> {
  await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
  await page.getByTestId("nueva-partida").click();
  await expect(page.getByTestId("senda-tras")).toBeVisible();
}

/** Senda ante el despliegue de una batalla que, jugada por la IA en los dos bandos, dura al menos `utMin` UT. */
function sendaConBatallaLarga(utMin: number): RunState {
  const ctx = sendaCtx();
  for (let seed = SEMILLA; seed < SEMILLA + 80; seed++) {
    const run = marchar(conPrimeraParada("batalla", enTramo("ocaso", 2, 1, nueva(seed))));
    if (run.pendiente?.fase !== "despliegue") continue;
    const enBatalla = desplegarTodas(run);
    if (enBatalla.fase !== "batalla") continue;
    if (playBattle(ctx, battleSetup(ctx, enBatalla)).state.time >= utMin) return run;
  }
  throw new Error("ninguna semilla da una batalla de más de tres tramos");
}

test.describe("La Senda v2: tras la batalla y medidor del tramo", () => {
  test("TC-635 con muerte permanente, la unidad caída muere: se ve con su epitafio y la compañía tiene una menos", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada((r) => r.ganada && r.caidas.length > 0);
    await inyectarBatalla(page, b);
    await continuar(page);
    await evidencia(page, "batalla-terminada");
    await aTras(page);
    const g = await leerGuardado(page);
    expect(g.muertas.length).toBeGreaterThan(0);
    expect(g.compania.length).toBe(b.run.compania.length - g.muertas.length);
    for (const m of g.muertas) {
      const fila = page.getByTestId(`muerta-${m.key}`);
      await expect(fila).toContainText(`Aquí yace ${m.nombre}`);
      await expect(page.getByTestId(`senda-tras-exp-${m.key}`)).toHaveCount(0);
    }
    const tiempo = page.getByTestId("senda-tras-tiempo");
    const tramos = Number(await tiempo.getAttribute("data-tramos"));
    await expect(tiempo).toHaveAttribute("data-reloj-despues", String(b.run.reloj + tramos));
    // Experiencia de las vivas, con su desglose o su motivo.
    for (const u of g.compania) {
      const gana = page.getByTestId(`senda-tras-exp-${u.key}`);
      const no = page.getByTestId(`senda-tras-sin-exp-${u.key}`);
      expect((await gana.count()) + (await no.count())).toBe(1);
    }
    await expect(page.getByTestId("senda-tras-experiencia")).toContainText("+");
    await evidencia(page, "tras-con-muerta");
    // C2-07: el botín está en la misma pantalla; al elegir una carta y continuar, la pantalla se va.
    const pb = g.pendiente;
    if (pb?.fase !== "botin") throw new Error("sin botín");
    await elegirBotin(
      page,
      pb.opciones.findIndex((o) => o.disponible && !o.pideUnidad),
    );
    await expect(page.getByTestId("senda-tras")).toHaveCount(0);
    await evidencia(page, "despues-de-continuar");
  });

  test("TC-636 en modo clásico, la unidad caída vuelve con sus PV y sigue en la compañía", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const b = batallaTerminada(
      (r) => r.ganada && r.caidas.length > 0,
      (r) => r,
      (seed) => enModo(true, seed),
    );
    expect(b.run.muertePermanente).toBe(false);
    await inyectarBatalla(page, b);
    await continuar(page);
    await evidencia(page, "batalla-terminada");
    await aTras(page);
    const g = await leerGuardado(page);
    expect(g.compania.length + g.muertas.length).toBe(b.run.compania.length);
    await expect(page.locator('[data-testid^="muerta-"]')).toHaveCount(0);
    await expect(page.locator('[data-testid^="senda-tras-caida-"]').first()).toContainText(
      "cayó y vuelve con",
    );
    await expect(page.getByTestId("senda-cabecera").getByTestId("sello-modo")).toHaveAttribute(
      "data-modo",
      "clasico",
    );
    await evidencia(page, "tras-con-caida");
  });

  test("TC-637 [alternativo] una derrota termina la senda; el botín Experiencia sin participantes elegibles no se puede dar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    // Ola 7 (DEC-125): las primeras batallas de la senda larga son más fáciles; la derrota se busca con la compañía
    // malherida (1 PV).
    const b = batallaTerminada(
      (r) => !r.ganada,
      (r) => ({ ...r, compania: r.compania.map((u) => ({ ...u, pv: 1 })) }),
    );
    await inyectarBatalla(page, b);
    await continuar(page);
    await aTras(page);
    await expect(page.getByTestId("senda-tras")).toHaveAttribute("data-ganada", "false");
    await expect(page.getByTestId("senda-tras-experiencia")).toHaveCount(0);
    await evidencia(page, "tras-la-derrota");
    await page.getByTestId("senda-tras-continuar").click();
    await expect(page.getByTestId("senda-fin")).toHaveAttribute("data-resultado", "derrota");
    await evidencia(page, "fin-por-derrota");

    // Botín con la opción «Experiencia» y nadie que participara: no se puede elegir y dice por qué.
    const def = sendaCtx().config.botin.tabla.find((t) =>
      t.efectos.some((e) => e.kind === "experiencia" && e.a === "elegida"),
    );
    if (!def) throw new Error("sin botín de Experiencia");
    const botin = enBotin();
    const p = botin.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    const run: RunState = {
      ...botin,
      pendiente: {
        ...p,
        participantes: [],
        opciones: [
          {
            id: def.id,
            texto: def.name,
            descripcion: def.description,
            coste: { provisiones: 0, tramos: 0 },
            efectos: def.efectos,
            pideUnidad: true,
            disponible: true,
            motivo: null,
          },
          ...p.opciones.filter((o) => o.id !== def.id),
        ],
      },
    };
    const otra = await page.context().browser()?.newContext();
    if (!otra) throw new Error("sin navegador");
    const pagina = await otra.newPage();
    const origen = new URL(page.url()).origin;
    await inyectar(pagina, run);
    await pagina.goto(`${origen}/?modo=senda&anim=0&ia=0`);
    await pagina.getByTestId("senda-continuar").click();
    await expect(pagina.getByTestId("senda-botin-0")).toBeDisabled();
    await expect(pagina.getByTestId("senda-botin-sin-unidades-0")).toContainText(
      "solo la gana quien participa",
    );
    await evidencia(pagina, "botin-experiencia-sin-participantes");
    await otra.close();
  });

  test("TC-638 el medidor del tramo avanza con las UT y el contador sube al llenarse; el marco toma el color de la franja", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const ctx = sendaCtx();
    // Rival sorteado (no la victoria segura): la batalla dura lo bastante para llenar más de un tramo. Cuánto dura
    // depende del conjunto de reglas (DEC-096), así que se busca la primera semilla cuya batalla, jugada por la IA,
    // pasa de tres tramos.
    const run = sendaConBatallaLarga(3 * utPerStretch(ctx, nueva()));
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error("sin despliegue");
    await inyectar(page, run);
    await continuar(page);
    await page.getByTestId("senda-desplegar").click();
    const medidor = page.getByTestId("medidor-tramo");
    await expect(medidor).toBeVisible(CARGA);
    const porTramo = utPerStretch(ctx, run);
    await expect(medidor).toHaveAttribute("data-ut-por-tramo", String(porTramo));
    await expect(page.locator(".marco-tablero")).toHaveAttribute("data-filete", "var(--pd-ocaso)");
    await evidencia(page, "medidor-al-empezar");
    const tramos0 = Number(await medidor.getAttribute("data-tramos"));
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    await iaPorMi(page);
    // Avanza: las UT suben y, al llenarse la barra (un múltiplo de utPerStretch), el contador sube.
    await expect
      .poll(async () => Number(await medidor.getAttribute("data-ut")), { timeout: 150_000 })
      .toBeGreaterThan(0);
    await evidencia(page, "medidor-avanzando");
    await expect
      .poll(async () => Number(await medidor.getAttribute("data-tramos")), { timeout: 150_000 })
      .toBeGreaterThan(tramos0);
    const ut = Number(await medidor.getAttribute("data-ut-total"));
    const tramos = Number(await medidor.getAttribute("data-tramos"));
    expect(tramos).toBe(battleStretches(ctx, run, ut));
    await evidencia(page, "contador-subido");
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
    const utFin = Number(await medidor.getAttribute("data-ut-total"));
    await expect(medidor).toHaveAttribute("data-resto", String(utFin % porTramo));
    await evidencia(page, "medidor-al-terminar");
  });
});
