---
id: TC-1303
type: test
title: "La intención es la decisión real también con sucesos antes del turno del rival (unitario, núcleo)"
status: vigente
tags: [test, happy-path, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [packages/ai/test/intencion-ola5.test.ts, packages/ai/src/intencion.ts]
  depends_on: [TC-1006]
  related: [DEC-098, DEC-122]
---

# TC-1303 — La intención es la decisión real también con sucesos antes del turno del rival (unitario, núcleo)

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, v1 y v2, todos los perfiles)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** partidas IA contra IA (semillas 3, 5, 8, 11 y 13) con el ejército espejo; solo las activaciones de B con efectos de estado o ataques preparados entre medias.
- **Pasos:** se calcula la intención justo antes y se juega la activación real.
- **Resultado esperado:** mismo movimiento, misma acción y mismo objetivo; la vida del objetivo en la previsión es la que tiene al recibir el golpe. Amplía TC-1006 (que sigue en verde).
- **Evidencia:** `tests/evidence/<fecha>/TC-1303/resumen.json`.
