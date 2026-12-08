import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      "packages/*/vitest.config.ts",
      "apps/*/vitest.config.ts",
      "apps/*/vitest.v2.config.ts",
    ],
    reporters: ["default", ["json", { outputFile: "tests/results/unit.json" }]],
  },
});
