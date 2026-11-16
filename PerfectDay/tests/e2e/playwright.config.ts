import { defineConfig, devices } from "@playwright/test";

const CI = !!process.env.CI;

export default defineConfig({
  testDir: ".",
  outputDir: ".playwright",
  reporter: [["list"], ["./evidence-reporter.ts"]],
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @perfectday/server start",
      env: { PD_MATCH_LOG_DIR: "../../tests/results/matches" },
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
