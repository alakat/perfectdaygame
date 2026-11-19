---
id: TC-563
type: test
title: "Una ascensión no desbloqueada no se puede elegir"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-563 — Una ascensión no desbloqueada no se puede elegir

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** sin crónica. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** senda nueva; elegir compañía.
- **Resultado esperado:** la ascensión 1 está desactivada con su requisito; la senda empieza sin ascensión.
- **Evidencia:** `tests/evidence/<fecha>/TC-563/`: `01-ascension-bloqueada.png`, `02-senda-sin-ascension.png`.
