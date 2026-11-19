---
id: TC-472
type: test
title: "Abandonar la senda con confirmación"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-mapa.spec.ts]
  related: [DEC-054]
---

# TC-472 — Abandonar la senda con confirmación

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda recién creada inyectada. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** pulsar «Abandonar» y cancelar; volver a pulsar y confirmar.
- **Resultado esperado:** cancelar no cambia la pantalla ni el guardado; confirmar lleva al fin con resultado «abandono», también en el guardado.
- **Evidencia:** `tests/evidence/<fecha>/TC-472/`: `01-confirmacion-de-abandono.png`, `02-cancelado-sigue-en-el-mapa.png`, `03-fin-por-abandono.png`.
