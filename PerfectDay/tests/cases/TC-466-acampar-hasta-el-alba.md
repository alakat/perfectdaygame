---
id: TC-466
type: test
title: "Acampar hasta el alba desde el mapa"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-mapa.spec.ts]
  related: [DEC-054]
---

# TC-466 — Acampar hasta el alba desde el mapa

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda recién creada con la compañía herida (un tercio de sus PV) y, desde R2, con `malosEncuentrosActo` en `malosEncuentros.maxPorActo` para que acampar al raso no sortee un mal encuentro; opción y resultado esperados de restOptions() y applyAction en senda-fixtures.ts. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** abrir «Descansar»; comprobar las tres opciones; elegir «Acampar hasta el alba»; marchar a la parada siguiente.
- **Resultado esperado:** la ficha enseña el reloj final (`hasta`), el coste y la cura de restOptions(); tras acampar, el reloj es el anunciado, las provisiones bajan el coste y los PV son los del núcleo; el botón de descansar queda desactivado con su motivo hasta la parada siguiente, donde descansoUsado vuelve a false.
- **Evidencia:** `tests/evidence/<fecha>/TC-466/`: `01-pantalla-de-descansar.png`, `02-mapa-tras-acampar-descanso-gastado.png`, `03-parada-siguiente.png`.
