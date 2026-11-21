---
id: TC-537
type: test
title: "Métricas del reloj y de las penalizaciones"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-informe.test.ts]
---

# TC-537 — Métricas del reloj y de las penalizaciones

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** dos crónicas de prueba (una senda de dos días con malos encuentros, aflicción, descansos, ingresos, batallas de cada luz y un día perfecto, y otra de un día).
- **Pasos:** resumir las sendas y construir el informe de R2.
- **Resultado esperado:** días por senda 1,5; batallas por luz 2/1/1 (50, 25 y 25 %); gasto en descansos 20 %; malos encuentros 0,5 + 0,5 por senda; días perfectos por senda ganada 0,5; y su reflejo en la tabla final (indicadores 29, 30 y 31) y en los datos vigilados (malos encuentros y días perfectos).
- **Evidencia:** `tests/evidence/<fecha>/TC-537/metricas.json`.
