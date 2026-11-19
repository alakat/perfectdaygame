---
id: TC-495
type: test
title: "Límites de las maldiciones"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [packages/senda/test/afflictions.test.ts]
---

# TC-495 — Límites de las maldiciones

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** contexto lineal de prueba con maxMaldiciones maldiciones cargadas, y sin ninguna.
- **Pasos:** poner una maldición más; elegir una opción de solo quitar maldición.
- **Resultado esperado:** la nueva sustituye a la más antigua (reliquiaPerdida con causa sustituida); quitar sin tener: OBJETIVO_INVALIDO.
- **Evidencia:** `tests/evidence/<fecha>/TC-495/limites-maldiciones.json`.
