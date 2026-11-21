---
id: TC-672
type: test
title: "En el tutorial y en un puzle la guía y los marcos de casilla objetivo siguen viéndose"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-092, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-672 — En el tutorial y en un puzle la guía y los marcos de casilla objetivo siguen viéndose

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[REQ-092]] (carril U, ESP-012 §7.1, tarea U1-08)
- **Datos de prueba:** tutorial, lección 1, y puzle «alcance», con `anim=0&ia=0`, 1440 × 900.
- **Pasos:** abrir la lección y mirar la guía y las casillas de guía; abrir el puzle, mover el Arquero a (4,6) y disparar al Soldado en (4,3).
- **Resultado esperado:** la guía y su paso se ven en la columna derecha sin tapar el tablero y el marco de guía está en (6,2); el puzle se juega con la pantalla nueva y se resuelve.
- **Evidencia:** `tests/evidence/<fecha>/TC-672/`: capturas numeradas por paso (`NN-<paso>.png`).
