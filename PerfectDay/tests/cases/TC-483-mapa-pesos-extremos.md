---
id: TC-483
type: test
title: "Reglas del generador bajo pesos extremos"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-042, ESP-009]
  implemented_by: [packages/senda/test/map.test.ts]
---

# TC-483 — Reglas del generador bajo pesos extremos

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-042]]
- **Datos de prueba:** configuraciones de prueba con un solo tipo de parada con peso, todos los pesos a 0 o solo paradas sin combate; paradasPorEtapa [1,1], [2,3] y [3,3]; semillas 1 a 60.
- **Pasos:** generar el mapa con cada combinación y comprobar las reglas.
- **Resultado esperado:** el generador impone las cinco reglas aunque los pesos no las permitan.
- **Evidencia:** `tests/evidence/<fecha>/TC-483/pesos-extremos.json`.
