---
id: TC-1301
type: test
title: "La ficha abierta desde la batalla conserva los estados al cambiar de unidad (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola5-combate.test.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/ui/senda/SendaScreen.tsx, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-103, DEC-120]
---

# TC-1301 — La ficha abierta desde la batalla conserva los estados al cambiar de unidad (unitario)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** ficha propia abierta desde la batalla con los estados de tres unidades (Envenenado, Trabado, ninguno) y ficha abierta fuera de la batalla.
- **Pasos:** `cambiarFicha` hacia otra unidad y de vuelta.
- **Resultado esperado:** cada unidad lleva sus estados de la batalla y el mapa viaja con la ficha; fuera de la batalla, sin estados.
- **Evidencia:** `tests/evidence/<fecha>/TC-1301/cambiar-ficha.json`.
