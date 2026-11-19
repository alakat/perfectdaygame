---
id: TC-494
type: test
title: "Maldiciones"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [packages/senda/test/afflictions.test.ts]
---

# TC-494 — Maldiciones

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** contexto lineal de prueba; encuentros a medida; dos maldiciones antes del jefe.
- **Pasos:** recibir y quitar maldiciones con encuentros; vencer al jefe; puntuar.
- **Resultado esperado:** se reciben y se quitan; el jefe quita recompensaJefe.quitaMaldiciones; runScore resta maldicion por cada una que queda.
- **Evidencia:** `tests/evidence/<fecha>/TC-494/jefe-quita-maldicion.json`.
