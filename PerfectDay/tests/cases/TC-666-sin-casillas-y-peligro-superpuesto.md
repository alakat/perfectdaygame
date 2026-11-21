---
id: TC-666
type: test
title: "Sin casillas alcanzables Mover se apaga; con la zona de peligro las capas se superponen"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-061, REQ-092, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-666 — Sin casillas alcanzables Mover se apaga; con la zona de peligro las capas se superponen

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]] (carril U, ESP-012 §7.1, tarea U1-04)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900: el Soldado A1 empieza encajonado.
- **Pasos:** mirar «Mover» y pulsarlo; activar la zona de peligro con la tecla P; pintar el alcance encima de una casilla de peligro y sobre una casilla de hierba fuera del peligro.
- **Resultado esperado:** «Mover» se ve apagado con «Sin casillas libres» y no resalta nada; la zona de peligro se pinta y la leyenda la marca activa con su detalle; el alcance encima del peligro cambia la casilla y el magenta sigue viéndose debajo (más azul que el alcance solo).
- **Evidencia:** `tests/evidence/<fecha>/TC-666/`: capturas numeradas por paso (`NN-<paso>.png`), `03-peligro-y-alcance-en-grises.png` y `04-medidas.json`.
