---
id: TC-1312
type: test
title: "La ficha abierta desde la batalla conserva los estados al cambiar de unidad (E2E)"
status: vigente
tags: [test, happy-path, error, nivel-e2e, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola5-combate.spec.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-103, DEC-120]
---

# TC-1312 — La ficha abierta desde la batalla conserva los estados al cambiar de unidad (E2E)

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** batalla de La Senda con el Asesino Envenenado, el Mago Paralizado y el Goliath sin estados.
- **Pasos:** «Ficha completa» de la activa y «Siguiente» tres veces; luego «Anterior».
- **Resultado esperado:** cada ficha enseña los estados de esa unidad en la batalla (o ninguno), en los dos sentidos.
- **Evidencia:** `tests/evidence/<fecha>/OLA5/TC-1312/`; copia `okf/arte/exp-arte/o5-TC-1312-*.png`.
