---
id: TC-878
type: test
title: "Ficha de unidad de la compañía con aro de veteranía"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, ficha]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-878 — Ficha de unidad de la compañía con aro de veteranía

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda nueva con 3 plazas.
- **Pasos:** Abrir la compañía desde el mapa y la ficha de la primera unidad.
- **Resultado esperado:** La ficha muestra el sprite PNG azul con el aro de su rango bajo los pies (DEC-090).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-878/` (ficha.png).
