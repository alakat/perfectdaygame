// Simulador headless (H1). En F0 solo comprueba que resuelve los paquetes del monorepo.
import { CONTENT_SCHEMA_VERSION } from "@perfectday/content";
import { RULES_CORE_VERSION } from "@perfectday/rules-core";

console.log(
  `sim: rules-core ${RULES_CORE_VERSION}, esquema de contenido ${CONTENT_SCHEMA_VERSION}`,
);
