---
id: TC-560
type: test
title: "Con el desbloqueo en la crónica, la compañía bloqueada se puede elegir"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-560 — Con el desbloqueo en la crónica, la compañía bloqueada se puede elegir

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** crónica con el desbloqueo de «Los Errantes» (id leído de `companias[].desbloqueo`); semilla 77. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** senda nueva; elegir «Los Errantes».
- **Resultado esperado:** la compañía no está bloqueada; la senda se crea con esa compañía y esa semilla.
- **Evidencia:** `tests/evidence/<fecha>/TC-560/`: `01-compania-desbloqueada.png`, `02-senda-con-la-compania.png`.
