---
id: TC-351
type: test
title: "El botón y la tecla P conmutan la zona de peligro"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola1-tablero.spec.ts]
  related: [DEC-042]
---

# TC-351 — El botón y la tecla P conmutan la zona de peligro

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`.
- **Pasos:** abrir la partida; pulsar «Zona de peligro (P)»; pulsar la tecla «P» dos veces.
- **Resultado esperado:** apagada, el tablero expone `data-zona-peligro="false"` y 0 casillas; encendida, `data-peligro-ahora` y `data-peligro-tras-mover` son mayores que 0, `data-peligro-casillas` es su suma y aparece la leyenda; la tecla «P» apaga y vuelve a encender.
- **Evidencia:** `tests/evidence/<fecha>/TC-351/` (capturas).
