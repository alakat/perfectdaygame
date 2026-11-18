import { defineConfig, devices } from "@playwright/test";

const CI = !!process.env.CI;
// Puertos propios (PD_E2E_CLIENT_PORT / PD_E2E_SERVER_PORT) para lanzar los E2E en un worktree sin chocar con
// un `pnpm dev` ya levantado en 5173/2567.
const CLIENT_PORT = process.env.PD_E2E_CLIENT_PORT ?? "5173";
const SERVER_PORT = process.env.PD_E2E_SERVER_PORT ?? "2567";

export default defineConfig({
  testDir: ".",
  outputDir: ".playwright",
  globalSetup: "./global-setup.ts",
  // Un reintento: algunos E2E con temporizadores son sensibles a la carga de la máquina; Playwright los marca como «flaky».
  retries: 1,
  // Pocos workers: los E2E con Phaser y dos navegadores por test saturan la máquina y se vuelven inestables.
  workers: 2,
  reporter: [["list"], ["./evidence-reporter.ts"]],
  use: { baseURL: `http://localhost:${CLIENT_PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @perfectday/server start",
      // Servidor de test: proveedor de identidad falso (DEC-017, solo test), base de datos desechable y plazos cortos.
      env: {
        PD_AUTH_FAKE: "1",
        PORT: SERVER_PORT,
        PD_PUBLIC_URL: `http://localhost:${CLIENT_PORT}`,
        PD_DB_FILE: "../../tests/results/e2e.sqlite",
        PD_SESSION_SECRET: "e2e-secreto-solo-para-tests-0123456789",
      },
      url: `http://localhost:${SERVER_PORT}/health`,
      reuseExistingServer: !CI,
    },
    {
      command: `pnpm --filter @perfectday/client exec vite --port ${CLIENT_PORT} --strictPort`,
      env: { PD_SERVER_URL: `http://localhost:${SERVER_PORT}` },
      url: `http://localhost:${CLIENT_PORT}`,
      reuseExistingServer: !CI,
    },
  ],
});
