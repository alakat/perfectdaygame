---
id: TC-565
type: test
title: "Un día no válido juega la senda de hoy y avisa"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-565 — Un día no válido juega la senda de hoy y avisa

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** `?modo=senda&dia=2026-02-30`; hoy es la fecha UTC del sistema. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** abrir La Senda; jugar la senda del día.
- **Resultado esperado:** se avisa del día no válido y la senda creada es la de hoy.
- **Evidencia:** `tests/evidence/<fecha>/TC-565/`: `01-dia-invalido.png`, `02-senda-de-hoy.png`.
