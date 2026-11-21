---
id: TC-558
type: test
title: "Terminar una senda la añade a la crónica"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-558 — Terminar una senda la añade a la crónica

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda con la victoria sobre el jefe del primer acto anotada en su crónica de eventos (hito de desbloqueo), inyectada sin crónica previa (`cronica: null`) para que sus desbloqueos sean nuevos. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; abandonar; «Otra senda»; ver el inicio a 390×844.
- **Resultado esperado:** el fin marca como nuevos los desbloqueos de runUnlocks; la crónica guardada cuenta 1 senda con esos desbloqueos; el inicio muestra la puntuación de runScore y los desbloqueos.
- **Evidencia:** `tests/evidence/<fecha>/TC-558/`: `01-fin-con-desbloqueos.png`, `02-cronica-en-el-inicio.png`.
