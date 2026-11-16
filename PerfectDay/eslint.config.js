import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "build/**",
      "spikes/*/build/**",
      "tests/evidence/**",
      "tests/results/**",
      "MapGenerator/**",
      "PerfectDayGame/**",
      "PerfectDay_Client/**",
      "PerfectDay_MinisDatabase/**",
      "perfectday-google-web/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } } },
);
