---
id: TC-662
type: test
title: "Línea de tiempo con la pila vacía y con la partida terminada"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [apps/client/test/combate.test.ts]
  related: [DEC-077]
---

# TC-662 — Línea de tiempo con la pila vacía y con la partida terminada

- **Tipo:** camino alternativo (error)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.1, tarea U1-02)
- **Datos de prueba:** estado inicial del hot-seat con la semilla 7, con la pila vaciada, sin activación en curso y con la partida terminada.
- **Pasos:** construir el modelo en cada caso, también con un fantasma.
- **Resultado esperado:** con la pila vacía solo queda la ficha de quien actúa ahora; sin activación no hay fichas; con la partida terminada no hay fichas, ni bandas, ni «más tarde», ni fantasma, y el modelo lo marca como terminada (la pantalla lo dice: lo comprueba también [[TC-671]]).
- **Evidencia:** `tests/evidence/<fecha>/TC-662/`: ficheros JSON del caso.
