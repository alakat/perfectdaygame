---
id: TC-471
type: test
title: "Guardados que no se pueden cargar"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-inicio.spec.ts]
  related: [DEC-054, DEC-137]
---

# TC-471 — Guardados que no se pueden cargar

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** tres guardados inyectados: texto que no es JSON, una versión que no es la 2 y configHash cambiado. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** abrir La Senda con cada guardado; empezar otra senda.
- **Resultado esperado:** senda-guardado-invalido con data-code FORMATO, VERSION y CONFIG_DISTINTA; solo CONFIG_DISTINTA dice «Esta senda se guardó con otra versión de las reglas»; no hay «Continuar» y el guardado no se borra hasta empezar otra senda, que se puede empezar sin confirmación y se guarda con la versión 2.
- **Evidencia:** `tests/evidence/<fecha>/TC-471/`: `01-aviso-formato.png`, `02-aviso-version.png`, `03-aviso-config_distinta.png`, `04-otra-senda-empezada.png`.
- **Cambio (DEC-137):** el caso VERSION usa ahora un guardado con `version` 2 (la 3 es la vigente) y la senda nueva queda con `version` 3.
