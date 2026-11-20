---
id: TC-658
type: test
title: "A 1200 y a 1000 px los paneles pasan debajo y nada se solapa"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-061, REQ-092, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-658 — A 1200 y a 1000 px los paneles pasan debajo y nada se solapa

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]] (carril U, ESP-012 §7.1, tarea U1-01)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`; ventanas de 1200 × 900 y 1000 × 900.
- **Pasos:** abrir la partida en cada ancho; medir las cajas de las tres columnas, de la línea de tiempo, del marco y de la barra de acciones.
- **Resultado esperado:** las columnas laterales quedan debajo de la central; ninguna caja se solapa con otra; el tablero sigue centrado y no hay desplazamiento horizontal de la página.
- **Evidencia:** `tests/evidence/<fecha>/TC-658/`: capturas numeradas por paso (`NN-<paso>.png`).
