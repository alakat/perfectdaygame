---
id: TC-1420
type: test
title: "Puntuación sin margen y senda perfecta sin reloj"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [packages/senda/test/sin-plazo.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1420 — Puntuación sin margen y senda perfecta sin reloj

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda.json real; victoria a medida en el tramo 5000 con 2 días cerrados y perfectos, sin muertes ni cicatrices. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real).
- **Pasos:** Calcular `runScore`.
- **Resultado esperado:** No hay línea `tramoDeMargen` ni campo `tramosDeMargen`; `sendaPerfecta` es verdadera aunque el reloj sea muy alto.
- **Evidencia:** `tests/evidence/<fecha>/TC-1420/` (puntuacion.json).
