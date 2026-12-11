import { defineProject } from "vitest/config";

// DEC-096: tests del cliente con el conjunto de reglas «v2» (núcleo del daño v2), fijado por entorno.
export default defineProject({
  test: { name: "client-v2", include: ["test-v2/**/*.test.ts"], env: { PD_REGLAS: "v2" } },
});
