---
id: TC-660
type: test
title: "La línea de tiempo está encima del tablero, a todo el ancho, y resalta la unidad al pasar"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077, DEC-084]
---

# TC-660 — La línea de tiempo está encima del tablero, a todo el ancho, y resalta la unidad al pasar

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.1, tarea U1-02)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900.
- **Pasos:** medir la línea de tiempo y el marco; leer las cifras del eje; mirar la ficha de quien actúa; pasar por una ficha del carril de abajo; pulsar «Esperar».
- **Resultado esperado:** la línea de tiempo queda encima del marco y a todo el ancho de la ventana, abarcándolo ([[DEC-084]]; antes, con su mismo ancho); el eje rotula +0, +5 … +30; la ficha 1 es la unidad activa, en +0 y en el carril de arriba; al pasar por una ficha se resalta su unidad en el tablero y el tooltip dice «dentro de 0 UT (+0)»; tras esperar, la numeración sigue siendo 1, 2, 3… en el orden de la pila.
- **Evidencia:** `tests/evidence/<fecha>/TC-660/`: capturas numeradas por paso (`NN-<paso>.png`).
