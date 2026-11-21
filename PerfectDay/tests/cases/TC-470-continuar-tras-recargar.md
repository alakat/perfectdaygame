---
id: TC-470
type: test
title: "Recargar en el mapa y continuar la senda"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-inicio.spec.ts]
  related: [DEC-054]
---

# TC-470 — Recargar en el mapa y continuar la senda

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda recién creada inyectada; un alto hecho en la interfaz. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** continuar; hacer un alto; recargar la página; pulsar «Continuar».
- **Resultado esperado:** tras recargar, la misma compañía, día, franja y tramo, y provisiones, y el descanso del tramo sigue gastado.
- **Evidencia:** `tests/evidence/<fecha>/TC-470/`: `01-mapa-antes-de-recargar.png`, `02-inicio-tras-recargar.png`, `03-mapa-tras-continuar.png`.
