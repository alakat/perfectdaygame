---
id: TC-350
type: test
title: "La zona de peligro se calcula con los alcances y el movimiento de rules-core"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola1-tablero.test.ts]
  related: [DEC-042]
---

# TC-350 — La zona de peligro se calcula con los alcances y el movimiento de rules-core

- **Tipo:** camino feliz y alternativo
- **Nivel:** Unitario (Vitest)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** catálogo base y mapa original 10×10; ejércitos espejo de un solo tipo (`soldier`, `mage`) y `soldier,archer`, semilla 7.
- **Pasos:** calcular `threatZone` para el bando B; compararla con `shapeCells` del arma desde la posición del enemigo y desde cada casilla de `movementReach`; repetir con enemigos muertos, sin bando enemigo y con la partida terminada.
- **Resultado esperado:** «alcance ahora» coincide con el alcance del arma; «alcance tras mover» añade el alcance desde las casillas alcanzables y no repite las de «ahora»; cuentan los hechizos de daño y no la curación ni la parálisis; sin enemigos vivos o con la partida terminada la zona está vacía.
- **Evidencia:** `tests/evidence/<fecha>/TC-350/` (`zona-soldado.json`).
