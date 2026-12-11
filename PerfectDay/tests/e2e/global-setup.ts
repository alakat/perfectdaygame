// Calentamiento de la batería E2E: el servidor de desarrollo de Vite transforma cada módulo en su primera visita,
// así que la primera entrada a una sala tras arrancar tarda varios segundos y hacía fallar en frío al primer test
// con plazos cortos (TC-150). Se visita una vez la sala (con el servidor falso del cliente) antes de empezar.
import { chromium, type FullConfig } from "@playwright/test";
import { abrirEnLinea } from "./portada";

export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL ?? "http://localhost:5173";
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`${baseURL}/?falso=1&retardo=60000&anim=0`);
    await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
    await page.getByTestId("login-fake-nombre").fill("Calentamiento");
    await page.getByTestId("login-fake").click();
    const confirmar = page.getByTestId("alias-confirmar");
    await confirmar.or(page.getByTestId("entrar-lobby")).waitFor({ timeout: 60_000 });
    if (await confirmar.isVisible()) await confirmar.click();
    await page.getByTestId("entrar-lobby").click();
    await page.getByTestId("crear-privada").check();
    await page.getByTestId("crear-partida").click();
    await page.getByTestId("sala").waitFor({ timeout: 60_000 });
    // Práctica local: carga el tablero (Phaser) y la pantalla de partida.
    await page.goto(`${baseURL}/?modo=practica&semilla=1&anim=0`);
    await page.locator("canvas").first().waitFor({ timeout: 60_000 });
  } finally {
    await browser.close();
  }
}
