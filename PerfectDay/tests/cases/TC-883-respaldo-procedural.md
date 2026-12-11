---
id: TC-883
type: test
title: "[error] Si los assets no cargan queda el arte procedural, sin huecos"
status: vigente
tags: [test, error-path, nivel-e2e, senda, exp-arte, respaldo]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086, DEC-121]
---

# TC-883 — [error] Si los assets no cargan queda el arte procedural, sin huecos

- **Tipo:** camino de error o alternativo
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Las peticiones a `/arte/**` se abortan con `page.route`.
- **Pasos:** Abrir el descanso del mapa y la portada.
- **Resultado esperado:** Los sprites caen al lienzo procedural, los iconos al SVG, la hoguera y las tiendas a las procedurales y la portada al diorama isométrico con el título en texto; no queda ningún hueco ni imagen rota. Se comprueba un lienzo visible: el sprite de la cabecera ([[DEC-121]]) está oculto fuera de la batalla.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-883/` (descanso-sin-assets.png, portada-sin-assets.png).
