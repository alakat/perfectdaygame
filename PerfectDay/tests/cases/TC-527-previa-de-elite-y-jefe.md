---
id: TC-527
type: test
title: "Pantalla previa de élite y de jefe"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-noche.spec.ts]
  related: [DEC-054]
---

# TC-527 — Pantalla previa de élite y de jefe

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** senda con el plazo vencido, de noche y con un modificador fijado (`modificadorSiguiente`), ante una élite y ante un jefe (primera parada convertida). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar en cada caso y leer la pantalla previa.
- **Resultado esperado:** enseña el tipo de parada, el nombre y el perfil del rival, el modificador, la luz, los ajustes de cada unidad de los dos bandos y el aviso del recargo del plazo con su porcentaje.
- **Evidencia:** `tests/evidence/<fecha>/TC-527/`: `01-antes-de-elite.png`, `02-antes-de-jefe.png`.
