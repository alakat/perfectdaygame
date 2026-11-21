---
id: TC-671
type: test
title: "Práctica y hot-seat se juegan de principio a fin con la pantalla nueva"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-092, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-671 — Práctica y hot-seat se juegan de principio a fin con la pantalla nueva

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[REQ-092]] (carril U, ESP-012 §7.1, tarea U1-08)
- **Datos de prueba:** práctica y hot-seat con la semilla 3, `anim=0&ia=0`, «IA juega por mí».
- **Pasos:** abrir cada modo, comprobar la pantalla nueva y dejar jugar a la IA hasta el final.
- **Resultado esperado:** línea de tiempo, marco y panel de unidad visibles; la partida llega a la pantalla de fin y la línea de tiempo queda marcada como terminada.
- **Evidencia:** `tests/evidence/<fecha>/TC-671/`: capturas numeradas por paso (`NN-<paso>.png`).
