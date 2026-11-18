---
id: TC-380
type: test
title: "El pronóstico de combate coincide con el motor"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, pronostico]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola2-pronostico.test.ts]
  related: [DEC-048]
---

# TC-380 — El pronóstico de combate coincide con el motor

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** duelo preparado soldado (bando A, activo) contra lancero (bando B) adyacente, semilla 7; 3000 resoluciones reales de `decide()` con semillas distintas.
- **Pasos:** calcular `combatForecast` de la espada sobre el lancero; resolver la misma intención 3000 veces con el motor; comparar.
- **Resultado esperado:** daño esperado dentro del 4 % (o 2 PV), probabilidades de acierto, muerte y contraataque dentro de 0,03; el rango pronosticado contiene todo lo observado; la malla de tiradas recorre las 400 celdas; el pronóstico es determinista y no altera el estado.
- **Evidencia:** `tests/evidence/<fecha>/TC-380/` (JSON).
