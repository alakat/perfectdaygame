---
id: TC-561
type: test
title: "Sin el desbloqueo, la compañía no se puede elegir"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-561 — Sin el desbloqueo, la compañía no se puede elegir

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** sin crónica. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** senda nueva a 390×844.
- **Resultado esperado:** «Los Errantes» aparece bloqueada, con su botón desactivado y la descripción de su desbloqueo; sin desplazamiento horizontal.
- **Evidencia:** `tests/evidence/<fecha>/TC-561/`: `01-compania-bloqueada.png`.
