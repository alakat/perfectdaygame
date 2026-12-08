import { defineProject } from "vitest/config";

// DEC-096: la batería existente es la de las reglas originales («v1»); los tests de «v2» fijan su conjunto.
export default defineProject({ test: { name: "server", env: { PD_REGLAS: "v1" } } });
