import { expect, test } from "./evidence";

test("TC-020 el cliente muestra el servidor disponible", async ({ page, evidencia }) => {
  await page.goto("/");
  await evidencia(page, "inicio");
  const estado = page.getByTestId("estado-servidor");
  await expect(estado).toHaveAttribute("data-estado", "ok");
  await expect(estado).toContainText("protocolo v1");
  await evidencia(page, "servidor-disponible");
});

test("TC-021 el cliente avisa si el servidor no responde", async ({ page, evidencia }) => {
  await page.route("**/api/health", (route) => route.abort("connectionrefused"));
  await page.goto("/");
  const estado = page.getByTestId("estado-servidor");
  await expect(estado).toHaveAttribute("data-estado", "error");
  await expect(estado).toContainText("Servidor no disponible");
  await evidencia(page, "servidor-no-disponible");
});

test("TC-021 el cliente rechaza una respuesta fuera de protocolo", async ({ page, evidencia }) => {
  await page.route("**/api/health", (route) =>
    route.fulfill({ json: { status: "ok", "@class": "x" } }),
  );
  await page.goto("/");
  const estado = page.getByTestId("estado-servidor");
  await expect(estado).toHaveAttribute("data-estado", "error");
  await expect(estado).toContainText("fuera de protocolo");
  await evidencia(page, "respuesta-fuera-de-protocolo");
});
