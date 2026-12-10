---
id: TC-1305
type: test
title: "En táctil, un toque con la zona de peligro encendida enseña el detalle de la casilla (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola5-combate.test.ts, apps/client/src/game/peligro.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-100, DEC-120]
---

# TC-1305 — En táctil, un toque con la zona de peligro encendida enseña el detalle de la casilla (unitario)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** casilla sin acción, destino de «Mover» y objetivo de un arma; zona encendida y apagada.
- **Pasos:** `toquePeligro` con y sin casilla ya tocada.
- **Resultado esperado:** sin acción: ver / cerrar; destino de mover: ver y luego mover; zona apagada o arma elegida: el toque sigue su curso.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
