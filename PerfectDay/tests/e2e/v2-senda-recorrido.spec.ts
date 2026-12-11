// La Senda v2, carril C (R3, C3-03): recorrido completo con guardados inyectados encadenados, en los dos modos
// (BRIEF-C, C3-03; ESP-012 §8.1: sin depender del resultado de una batalla jugada). Inicio → mapa → previa → relevo →
// botín → ascenso → mercado → campamento → jefe → fin → crónica. Cada paso parte de un guardado construido con el
// núcleo (`serializeRun`) en el modo del recorrido y comprueba la pantalla y su sello del modo.
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import {
  RAPIDO,
  anteAsaltos,
  continuar,
  enAscenso,
  enBotinDe,
  enModo,
  enParada,
  enRelevo,
  inyectarBatalla,
  inyectarCronica,
  cronicaCompleta,
  jefeFinalGanado,
  leerGuardado,
  marcharA,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";
import { arrivals, type RunState } from "../../packages/senda/src/index";
import { verArticulo } from "./cartucho-b";
import { empezarCon } from "./nueva-senda";

const CARGA = { timeout: 30_000 };

/** La misma senda en el modo pedido (el modo es un dato del estado y no cambia durante la senda). */
const enElModo = (run: RunState, permanente: boolean): RunState => ({
  ...run,
  muertePermanente: permanente,
});

async function selloEs(page: Page, permanente: boolean): Promise<void> {
  await expect(page.getByTestId("senda-juego").getByTestId("sello-modo").first()).toHaveAttribute(
    "data-modo",
    permanente ? "permanente" : "clasico",
  );
}

async function recorrido(
  page: Page,
  evidencia: (p: Page, paso: string) => Promise<void>,
  permanente: boolean,
) {
  const ctx = sendaCtx();
  // 1. Inicio: senda nueva con el modo elegido en el selector.
  await inyectarCronica(page, cronicaCompleta());
  await page.goto(`/?modo=senda&semilla=20261119&${RAPIDO}`);
  await expect(page.getByTestId("senda-inicio")).toBeVisible();
  await page.getByTestId("senda-nueva").click();
  const selector = page.getByTestId("modo-muerte-permanente");
  await expect(selector).toBeChecked({ checked: ctx.config.modos.porDefecto === "permanente" });
  await selector.setChecked(permanente);
  await expect(page.getByTestId("senda-modo-frase")).toHaveAttribute(
    "data-modo",
    permanente ? "permanente" : "clasico",
  );
  await evidencia(page, "inicio");
  await empezarCon(page, "guardia");

  // 2. Mapa: la senda empieza en el modo elegido; se selecciona la primera parada elegible.
  await expect(page.getByTestId("senda-mapa")).toBeVisible();
  await selloEs(page, permanente);
  const nueva = await leerGuardado(page);
  expect(nueva.muertePermanente).toBe(permanente);
  const primera = arrivals(ctx, nueva)[0]?.paradaId;
  if (!primera) throw new Error("sin parada elegible");
  await page.getByTestId(`senda-nodo-${primera}`).click();
  await expect(page.getByTestId("senda-mapa-detalle")).toHaveAttribute("data-parada", primera);
  await evidencia(page, "mapa");

  // 3. Previa: una parada de varios asaltos (jefe del acto 1), marchando desde el mapa.
  const ante = anteAsaltos(permanente);
  await reemplazar(page, ante);
  await continuar(page);
  const jefe = arrivals(ctx, ante)[0]?.paradaId;
  if (!jefe) throw new Error("sin jefe");
  await marcharA(page, jefe);
  const previa = page.getByTestId("senda-despliegue");
  await expect(previa).toHaveAttribute("data-asalto", "1");
  await expect(page.getByTestId("senda-previa-asaltos-2")).toBeVisible();
  await selloEs(page, permanente);
  await evidencia(page, "previa");

  // 4. Relevo: el asalto 1 ganado con una caída; la caída está bloqueada.
  const relevo = enRelevo(ante, "u1");
  await reemplazar(page, relevo);
  await continuar(page);
  await expect(previa).toHaveAttribute("data-relevo", "true");
  await expect(previa).toHaveAttribute("data-asalto", "2");
  await expect(page.getByTestId("senda-desplegar-u1")).toBeDisabled();
  await expect(page.getByTestId("senda-despliegue-estado-u1")).toContainText(
    permanente ? "Muerta" : "Caída",
  );
  await evidencia(page, "relevo");

  // 5. Botín de élite: se elige una carta sin unidad y se continúa.
  const botin = enElModo(enBotinDe("elite", enModo(!permanente)), permanente);
  const pb = botin.pendiente;
  if (pb?.fase !== "botin") throw new Error("sin botín");
  const i = pb.opciones.findIndex((o) => o.disponible && !o.pideUnidad);
  await reemplazar(page, botin);
  await continuar(page);
  await expect(page.getByTestId("senda-botin")).toHaveAttribute("data-origen", "elite");
  await page.getByTestId(`senda-botin-${i}`).click();
  await evidencia(page, "botin");
  await page.getByTestId("senda-botin-continuar").click();
  await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("botin");

  // 6. Ascenso: se elige el primer atributo y se confirma.
  const ascenso = enElModo(enAscenso(), permanente);
  const pa = ascenso.pendiente;
  if (pa?.fase !== "ascenso") throw new Error("sin ascenso");
  const attr = pa.opciones[0];
  await reemplazar(page, ascenso);
  await continuar(page);
  await page.getByTestId(`senda-ascenso-${attr}`).click();
  await evidencia(page, "ascenso");
  await page.getByTestId("senda-ascenso-confirmar").click();
  await expect
    .poll(async () => {
      const g = await leerGuardado(page);
      return g.pendiente?.fase === "ascenso" ? g.pendiente.punto : "hecho";
    })
    .not.toBe(pa.punto);

  // 7. Mercado: a la cesta un artículo sin destinatario que alcance, pagar y salir.
  const mercado = enParada("mercado", enModo(!permanente));
  const pm = mercado.pendiente;
  if (pm?.fase !== "mercado") throw new Error("sin mercado");
  const art = pm.articulos.find(
    (a) =>
      a.disponible && !a.pideUnidad && a.tipo !== "quitarMaldicion" && a.tipo !== "quitarAfliccion",
  );
  await reemplazar(page, mercado);
  await continuar(page);
  await expect(page.getByTestId("senda-mercado")).toBeVisible();
  await selloEs(page, permanente);
  // EXP-CARTUCHO (DEC-088): «Comprar» cobra y entrega al momento, sin cesta.
  if (art) {
    await verArticulo(page, art.id);
    await page.getByTestId(`senda-comprar-${art.id}`).click();
    await expect(page.getByTestId("senda-mercado-comprado")).toBeVisible();
  }
  await evidencia(page, "mercado");
  await page.getByTestId("senda-mercado-salir").click();
  await expect(page.getByTestId("senda-mapa")).toBeVisible();

  // 8. Campamento: el primer descanso disponible.
  const campamento = enParada("campamento", enModo(!permanente));
  const pc = campamento.pendiente;
  if (pc?.fase !== "campamento") throw new Error("sin campamento");
  const descanso = pc.descansos.find((d) => d.disponible);
  await reemplazar(page, campamento);
  await continuar(page);
  await expect(page.getByTestId("senda-campamento")).toBeVisible();
  await evidencia(page, "campamento");
  if (descanso) await page.getByTestId(`senda-campamento-${descanso.descanso}`).click();
  else await page.getByTestId("senda-campamento-seguir").click();
  await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("campamento");

  // 9. Jefe final: la batalla ya ganada en su registro se retoma, se resuelve y lleva al fin.
  const final = jefeFinalGanado(!permanente);
  expect(final.run.muertePermanente).toBe(permanente);
  await page.evaluate(() => window.localStorage.clear());
  await inyectarBatalla(page, final);
  await continuar(page);
  await expect(page.getByTestId("fin-partida")).toBeVisible(CARGA);
  await expect(page.getByTestId("fin-partida")).toHaveAttribute("data-ganador", "A");
  await evidencia(page, "jefe-final");
  await page.getByTestId("nueva-partida").click();
  await page.getByTestId("senda-tras-continuar").click();

  // 10. Fin: victoria con el sello del modo y la puntuación.
  const fin = page.getByTestId("senda-fin");
  await expect(fin).toHaveAttribute("data-resultado", "victoria", CARGA);
  await expect(fin.getByTestId("sello-modo")).toHaveAttribute(
    "data-modo",
    permanente ? "permanente" : "clasico",
  );
  await expect(page.getByTestId("senda-puntos-total")).toBeVisible();
  await evidencia(page, "fin");

  // 11. Crónica: la senda entra en las mejores puntuaciones con su sello.
  await page.getByTestId("senda-otra").click();
  await expect(page.getByTestId("senda-cronica")).toBeVisible();
  await expect(page.getByTestId("senda-cronica-mejor-0-modo")).toHaveAttribute(
    "data-modo",
    permanente ? "permanente" : "clasico",
  );
  await evidencia(page, "cronica");
}

test.describe("La Senda v2: recorrido completo", () => {
  test("TC-786 recorrido completo con muerte permanente: inicio, mapa, previa, relevo, botín, ascenso, mercado, campamento, jefe, fin y crónica", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await recorrido(page, evidencia, true);
  });

  test("TC-787 recorrido completo en el modo clásico: el mismo camino sin muerte permanente", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await recorrido(page, evidencia, false);
  });
});
