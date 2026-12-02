---
id: TC-877
type: test
title: "Ascenso con el sprite grande y el aro del rango nuevo"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, ascenso]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-877 — Ascenso con el sprite grande y el aro del rango nuevo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda en un ascenso pendiente (`enAscenso()`).
- **Pasos:** Abrir el ascenso y elegir una opción.
- **Resultado esperado:** El sprite grande es la PNG a escala entera y lleva ya el aro de veteranía del rango al que asciende (`data-rango` = `data-rango-nuevo`).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-877/` (ascenso.png).
