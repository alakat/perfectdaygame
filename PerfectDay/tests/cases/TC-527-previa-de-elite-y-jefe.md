---
id: TC-527
type: test
title: "Pantalla previa de élite y de jefe: rival, perfil, modificador, luz y ajustes"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-047, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-noche.spec.ts]
  related: [DEC-054, DEC-137]
---

# TC-527 — Pantalla previa de élite y de jefe: rival, perfil, modificador, luz y ajustes

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** senda con el plazo vencido, de noche y con un modificador fijado (`modificadorSiguiente`), ante una élite y ante un jefe (primera parada convertida). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar en cada caso y leer la pantalla previa.
- **Resultado esperado:** enseña el tipo de parada, el nombre y el perfil del rival, el modificador, la luz, el número de unidades del asalto, los ajustes de cada unidad de los dos bandos y el aviso de los refuerzos del plazo («el rival trae N refuerzos», `refuerzosPlazo`).
- **Evidencia:** `tests/evidence/<fecha>/TC-527/`: `01-antes-de-elite.png`, `02-antes-de-jefe.png`.
- **Cambio (DEC-137):** la senda se prepara de noche (antes, con el plazo vencido) y se comprueba que no hay aviso de recargo.
