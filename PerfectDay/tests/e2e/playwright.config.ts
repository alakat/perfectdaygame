import { defineConfig, devices } from "@playwright/test";

const CI = !!process.env.CI;

export default defineConfig({
  testDir: ".",
  outputDir: ".playwright",
  // Un reintento: algunos E2E con temporizadores son sensibles a la carga de la máquina; Playwright los marca como «flaky».
  retries: 1,
  // Pocos workers: los E2E con Phaser y dos navegadores por test saturan la máquina y se vuelven inestables.
  workers: 2,
  reporter: [["list"], ["./evidence-reporter.ts"]],
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @perfectday/server start",
      // Servidor de test: proveedor de identidad falso (DEC-017, solo test), base de datos desechable y plazos cortos.
      env: {
        PD_AUTH_FAKE: "1",
        PD_DB_FILE: "../../tests/results/e2e.sqlite",
        PD_SESSION_SECRET: "e2e-secreto-solo-para-tests-0123456789",
      },
      url: "http://localhost:2567/health",
      reuseExistingServer: !CI,
    },
    {
      command: "pnpm --filter @perfectday/client dev",
      url: "http://localhost:5173",
      reuseExistingServer: !CI,
    },
  ],
});
