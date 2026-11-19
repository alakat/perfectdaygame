---
id: TC-449
type: test
title: "Plazo vencido y recargo del plazo"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009]
  implemented_by: [packages/senda/test/clock.test.ts]
---

# TC-449 — Plazo vencido y recargo del plazo

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda.json real; reloj puesto a medida para que una marcha cruce el plazo.
- **Pasos:** calcular el recargo en el plazo exacto, un minuto después, en horas empezadas y muy lejos; marchar cruzando el plazo y ganar la batalla.
- **Resultado esperado:** 0 hasta el plazo incluido; recargoPorHora por hora empezada hasta recargoMax; la senda sigue; el presupuesto rival lleva el recargo; plazoVencido una sola vez.
- **Evidencia:** `tests/evidence/<fecha>/TC-449/recargo.json`, `tests/evidence/<fecha>/TC-449/plazo-vencido.json`.
