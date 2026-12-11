// La Senda v2, carril C (R2, C2-09): el detalle de una reliquia como popup común al botín, el mercado y la cabecera
// (ESP-011 §5.4; BRIEF-C, regla cerrada 16; HU-066). La que se ofrece o se lleva está descubierta por verse, aunque la
// crónica no la tuviera todavía.
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import {
  continuar,
  cronicaConVistas,
  enBotinDe,
  enParada,
  inyectar,
  nueva,
  reemplazar,
  sendaCtx,
} from "./senda-fixtures";
import { verArticulo } from "./cartucho-b";

const nombre = (id: string) =>
  sendaCtx().config.reliquias.lista.find((r) => r.id === id)?.name ?? "";

async function comprobarPopup(page: Page, id: string, estado: string): Promise<void> {
  const popup = page.getByTestId("senda-reliquia-popup");
  await expect(popup).toBeVisible();
  const detalle = popup.getByTestId("senda-reliquia-detalle");
  await expect(detalle).toHaveAttribute("data-reliquia", id);
  await expect(detalle).toHaveAttribute("data-estado", estado);
  await expect(detalle).toContainText(nombre(id));
  await expect(detalle.getByTestId("senda-reliquia-efectos").locator("li").first()).toBeVisible();
}

test.describe("La Senda v2: detalle de reliquia común", () => {
  test("TC-735 pulsar una reliquia en el botín, el mercado o la cabecera abre el mismo detalle en un popup", async ({
    page,
    evidencia,
  }) => {
    // Botín de élite: la reliquia ofrecida se ve descubierta aunque la crónica esté vacía.
    const botin = enBotinDe("elite");
    const p = botin.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    const i = p.opciones.findIndex((o) => o.efectos.some((e) => e.kind === "reliquia"));
    const ef = p.opciones[i]?.efectos.find((e) => e.kind === "reliquia");
    if (ef?.kind !== "reliquia") throw new Error("la élite no ofrece reliquias");
    await inyectar(page, botin, { cronica: cronicaConVistas([]) });
    await continuar(page);
    await page.getByTestId(`senda-botin-detalle-${i}`).click();
    await comprobarPopup(page, ef.id, "descubierta");
    await evidencia(page, "detalle-en-el-botin");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("senda-reliquia-popup")).toHaveCount(0);
    // Abrir el detalle no elige la carta.
    await expect(page.getByTestId("senda-botin")).toHaveAttribute("data-elegida", "");

    // Mercado: la reliquia a la venta.
    const mercado = enParada("mercado");
    const m = mercado.pendiente;
    if (m?.fase !== "mercado") throw new Error("sin mercado");
    const art = m.articulos.find((a) => a.tipo === "reliquia" && a.reliquiaId);
    if (!art?.reliquiaId) throw new Error("sin reliquia a la venta");
    await reemplazar(page, mercado);
    await continuar(page);
    await verArticulo(page, art.id); // EXP-CARTUCHO: puestos en pestañas
    await page.getByTestId(`senda-articulo-detalle-${art.id}`).click();
    await comprobarPopup(page, art.reliquiaId, "descubierta");
    await evidencia(page, "detalle-en-el-mercado");
    await page
      .getByTestId("senda-reliquia-popup")
      .getByRole("button", { name: /cerrar/i })
      .click();
    await expect(page.getByTestId("senda-reliquia-popup")).toHaveCount(0);
    // EXP-CARTUCHO (DEC-088): sin cesta; ver el detalle no compra.
    await expect(page.getByTestId(`senda-articulo-${art.id}`)).toHaveAttribute(
      "data-vendido",
      "false",
    );

    // Cabecera: la reliquia que lleva la compañía.
    const llevada = art.reliquiaId;
    await reemplazar(page, { ...nueva(), reliquias: [llevada] });
    await continuar(page);
    await page.getByTestId(`senda-reliquia-abrir-${llevada}`).click();
    await comprobarPopup(page, llevada, "llevada");
    await expect(
      page.getByTestId("senda-reliquia-popup").getByTestId("senda-reliquia-afecta"),
    ).toBeVisible();
    await evidencia(page, "detalle-en-la-cabecera");
  });
});
