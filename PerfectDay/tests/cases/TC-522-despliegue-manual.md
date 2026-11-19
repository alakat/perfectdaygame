---
id: TC-522
type: test
title: "Despliegue manual en la zona de despliegue"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-retomar.spec.ts]
  related: [DEC-054]
---

# TC-522 — Despliegue manual en la zona de despliegue

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** despliegue de victoria segura; casillas de la zona leídas con `deployableCells` de protocol. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** elegir cada unidad y una casilla de la zona (las últimas, en orden inverso); desplegar.
- **Resultado esperado:** la zona propia está marcada; cada casilla elegida lleva su unidad; la batalla empieza y el guardado tiene esas casillas en ese orden.
- **Evidencia:** `tests/evidence/<fecha>/TC-522/`: `01-zona-de-despliegue.png`, `02-unidades-colocadas.png`, `03-batalla-con-las-casillas-elegidas.png`.
