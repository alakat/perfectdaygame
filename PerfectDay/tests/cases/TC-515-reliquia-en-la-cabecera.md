---
id: TC-515
type: test
title: "Tras elegir una reliquia del botín de élite aparece en su grupo de la cabecera"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-044, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-compania.spec.ts]
  related: [DEC-054]
---

# TC-515 — Tras elegir una reliquia del botín de élite aparece en su grupo de la cabecera

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** botín tras una élite (primera parada convertida en élite, victoria segura jugada con playBattle y resuelta con resolveBattle). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; elegir la primera reliquia de la oferta.
- **Resultado esperado:** antes de elegir, la cabecera dice «Sin reliquias»; la oferta marca la clase de cada opción; tras elegir, la reliquia aparece en el grupo «Reliquias» de la cabecera y no hay pactos.
- **Evidencia:** `tests/evidence/<fecha>/TC-515/`: `01-botin-de-elite.png`, `02-reliquia-en-la-cabecera.png`.
