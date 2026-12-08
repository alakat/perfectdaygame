import { defineProject } from "vitest/config";

// DEC-096: esta batería es la de las reglas originales y se ejecuta siempre con el conjunto «v1», esté cual esté
// activo en reglas.json. Los tests del conjunto «v2» van aparte, en test-v2/ (vitest.v2.config.ts).
export default defineProject({
  test: { name: "client", include: ["test/**/*.test.ts"], env: { PD_REGLAS: "v1" } },
});
