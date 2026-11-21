// La Senda v2, carril C (R2, C2-03): inventario de reliquias, pactos y maldiciones (ESP-011 §5.4; BRIEF-C, regla
// cerrada 16). Tres estantes con todas las de `senda.json` válidas en el modo, en tres estados: llevada, descubierta
// (`cronica.reliquiasVistas`) y sin descubrir (silueta, sin nombre). Lo que se ve queda descubierto para siempre.
import type { Page } from "@playwright/test";
import type { ReliquiaDef } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  continuar,
  cronicaConVistas,
  enBotinDe,
  inyectar,
  leerCronica,
  leerGuardado,
  nueva,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";

async function abrirInventario(page: Page): Promise<void> {
  await page.getByTestId("senda-abrir-inventario").click();
  await expect(page.getByTestId("senda-inventario")).toBeVisible();
}

/** Reliquias, pactos y maldiciones que existen en una senda con muerte permanente. */
function validasPermanente(): readonly ReliquiaDef[] {
  return sendaCtx().config.reliquias.lista.filter(
    (r) => !r.soloModo || r.soloModo === "permanente",
  );
}

test.describe("La Senda v2: inventario de reliquias", () => {
  test("TC-716 tres estantes con las tres clases y los tres estados: llevada, descubierta y sin descubrir", async ({
    page,
    evidencia,
  }) => {
    const lista = validasPermanente();
    const reliquias = lista.filter((r) => r.clase === "reliquia");
    const [llevada, vista, oculta] = reliquias;
    if (!llevada || !vista || !oculta) throw new Error("hacen falta tres reliquias");
    const run = { ...nueva(), reliquias: [llevada.id] };
    await inyectar(page, run, { cronica: cronicaConVistas([vista.id]) });
    await continuar(page);
    await abrirInventario(page);
    await evidencia(page, "inventario-abierto");
    // Tres estantes con todas las de su clase válidas en el modo de la senda.
    for (const clase of ["reliquia", "pacto", "maldicion"] as const)
      await expect(page.getByTestId(`senda-estante-${clase}`)).toHaveAttribute(
        "data-cantidad",
        String(lista.filter((r) => r.clase === clase).length),
      );
    const soloClasico = sendaCtx().config.reliquias.lista.filter((r) => r.soloModo === "clasico");
    for (const r of soloClasico)
      await expect(page.getByTestId(`senda-inventario-${r.id}`)).toHaveCount(0);
    // Estados.
    await expect(page.getByTestId(`senda-inventario-${llevada.id}`)).toHaveAttribute(
      "data-estado",
      "llevada",
    );
    await expect(page.getByTestId(`senda-inventario-${vista.id}`)).toHaveAttribute(
      "data-estado",
      "descubierta",
    );
    const fOculta = page.getByTestId(`senda-inventario-${oculta.id}`);
    await expect(fOculta).toHaveAttribute("data-estado", "oculta");
    await expect(fOculta).toHaveAttribute("aria-label", "Reliquia sin descubrir");
    // Detalle de la llevada (seleccionada al abrir): efecto, a quién afecta y cómo llega.
    const detalle = page.getByTestId("senda-reliquia-detalle");
    await expect(detalle).toHaveAttribute("data-reliquia", llevada.id);
    await expect(detalle).toContainText(llevada.name);
    await expect(page.getByTestId("senda-reliquia-afecta")).toBeVisible();
    await expect(page.getByTestId("senda-reliquia-como")).not.toBeEmpty();
    await evidencia(page, "detalle-de-la-llevada");
    // La descubierta: nombre y efecto.
    await page.getByTestId(`senda-inventario-${vista.id}`).click();
    await expect(detalle).toHaveAttribute("data-estado", "descubierta");
    await expect(detalle).toContainText(vista.name);
    await expect(page.getByTestId("senda-reliquia-efectos").locator("li")).toHaveCount(
      vista.efectos.length,
    );
    await evidencia(page, "detalle-de-la-descubierta");
    // La sin descubrir: ni nombre ni efecto, solo su clase y cómo se descubre.
    await fOculta.click();
    await expect(detalle).toHaveAttribute("data-estado", "oculta");
    await expect(detalle).not.toContainText(oculta.name);
    await expect(detalle).not.toContainText(oculta.description);
    await expect(detalle).toContainText("Reliquia sin descubrir");
    await evidencia(page, "detalle-sin-descubrir");
  });

  test("TC-717 [alternativo] sin ninguna descubierta el detalle explica cómo se consiguen; un id desconocido se ve con su id", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, nueva(), { cronica: cronicaConVistas([]) });
    await continuar(page);
    await abrirInventario(page);
    await expect(
      page.locator('[data-testid^="senda-inventario-"][data-estado="oculta"]'),
    ).toHaveCount(validasPermanente().length);
    await expect(page.getByTestId("senda-reliquia-detalle-vacio")).toContainText(
      "Aún no has descubierto ninguna",
    );
    await evidencia(page, "ninguna-descubierta");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("senda-inventario")).toHaveCount(0);

    // Un guardado con una reliquia que la configuración no conoce: glifo genérico y su id.
    await reemplazar(page, { ...nueva(), reliquias: ["reliquia_que_no_existe"] });
    await continuar(page);
    await abrirInventario(page);
    const rara = page.getByTestId("senda-inventario-reliquia_que_no_existe");
    await expect(rara).toHaveAttribute("data-estado", "desconocida");
    await expect(page.getByTestId("senda-reliquia-detalle")).toContainText(
      "reliquia_que_no_existe",
    );
    await evidencia(page, "id-desconocido");
  });

  test("TC-743 una reliquia ofrecida en un botín y no elegida queda descubierta y sigue así en una senda nueva", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const botin = enBotinDe("elite");
    const p = botin.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    const ofrecidas = p.opciones.flatMap((o) =>
      o.efectos.flatMap((e) => (e.kind === "reliquia" || e.kind === "pacto" ? [e.id] : [])),
    );
    const noElegida = ofrecidas.at(-1);
    const elegida = p.opciones.find(
      (o) =>
        o.disponible && !o.pideUnidad && !o.efectos.some((e) => "id" in e && e.id === noElegida),
    );
    if (!noElegida || !elegida) throw new Error("el botín no ofrece dos opciones");
    await inyectar(page, botin, { cronica: cronicaConVistas([]) });
    await continuar(page);
    await expect(page.getByTestId("senda-botin")).toBeVisible();
    // Verla basta: queda anotada en la crónica.
    await expect
      .poll(async () => ((await leerCronica(page))?.reliquiasVistas as string[] | undefined) ?? [])
      .toContain(noElegida);
    await evidencia(page, "botin-con-la-reliquia");
    await page.getByTestId(`senda-botin-${p.opciones.indexOf(elegida)}`).click();
    await expect.poll(async () => (await leerGuardado(page)).fase).not.toBe("botin");
    await evidencia(page, "elegida-otra");

    // Senda nueva: la reliquia sigue descubierta (con su nombre), sin llevarla.
    await reemplazar(page, nueva(20261120));
    await continuar(page);
    await abrirInventario(page);
    const ficha = page.getByTestId(`senda-inventario-${noElegida}`);
    await expect(ficha).toHaveAttribute("data-estado", "descubierta");
    await ficha.click();
    const def = ctx.config.reliquias.lista.find((r) => r.id === noElegida);
    await expect(page.getByTestId("senda-reliquia-detalle")).toContainText(def?.name ?? "");
    await evidencia(page, "descubierta-en-otra-senda");
  });
});
