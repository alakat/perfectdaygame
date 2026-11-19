---
id: TC-523
type: test
title: "Casilla fuera de la zona de despliegue"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-retomar.spec.ts]
  related: [DEC-054]
---

# TC-523 — Casilla fuera de la zona de despliegue

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** despliegue de victoria segura; una casilla que no está en la zona propia. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** pulsar una casilla fuera de la zona; colocar una sola unidad; pulsar «Despliegue automático»; desplegar.
- **Resultado esperado:** la casilla no se acepta y se avisa; con el despliegue a medias no se puede empezar; «Despliegue automático» lo resuelve y la batalla empieza.
- **Evidencia:** `tests/evidence/<fecha>/TC-523/`: `01-casilla-fuera-de-la-zona-rechazada.png`, `02-vuelta-al-despliegue-automatico.png`.
