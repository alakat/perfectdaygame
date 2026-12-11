---
id: TC-1306
type: test
title: "La cabecera de La Senda espera a que se vea el final de la batalla (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola5-combate.test.ts, apps/client/src/game/senda/tras.ts, apps/client/src/ui/senda/SendaScreen.tsx, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-099, DEC-120]
---

# TC-1306 — La cabecera de La Senda espera a que se vea el final de la batalla (unitario)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** senda antes (PV 90) y después (PV 12) de la batalla.
- **Pasos:** `runDeCabecera` con el final sin mostrar, mostrado y sin batalla.
- **Resultado esperado:** sin mostrar el final, la de antes; mostrado o sin batalla, la resuelta.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
