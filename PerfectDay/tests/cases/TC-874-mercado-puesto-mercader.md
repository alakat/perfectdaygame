---
id: TC-874
type: test
title: "Mercado con el puesto y el mercader"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, mercado]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-874 — Mercado con el puesto y el mercader

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda en un mercado (`enParada("mercado")`) con 200 provisiones.
- **Pasos:** Abrir el mercado.
- **Resultado esperado:** La escena muestra `objeto-puesto-mercado` con `sprite-mercader` en el hueco de la derecha y la compañía delante; las cartas de reclutas llevan el sprite PNG con el aro de rango 1; las pestañas y las cartas siguen en su sitio.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-874/` (mercado.png).
