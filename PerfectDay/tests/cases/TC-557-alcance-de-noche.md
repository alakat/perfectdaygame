---
id: TC-557
type: test
title: "De noche, una unidad con arco muestra el aviso y su alcance reducido; de día, no"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-construccion.spec.ts]
  related: [DEC-057, DEC-059]
---

# TC-557 — De noche, una unidad con arco muestra el aviso y su alcance reducido; de día, no

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** u1 con el arco del catálogo enseñado (alcance máximo de al menos `luz.alcanceNoche.desde`); despliegues de noche y de día. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar en la batalla de noche; continuar en la de día.
- **Resultado esperado:** de noche aparecen el aviso general y el de u1 con el alcance máximo de día y de noche que da runCatalog; de día no hay aviso.
- **Evidencia:** `tests/evidence/<fecha>/TC-557/`: `01-aviso-de-noche.png`, `02-sin-aviso-de-dia.png`.
