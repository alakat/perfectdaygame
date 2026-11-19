---
id: TC-502
type: test
title: "Casillas de despliegue no válidas"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/deploy.test.ts]
---

# TC-502 — Casillas de despliegue no válidas

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** como TC-501, con casillas de la zona B, repetidas, en número distinto, fuera del mapa y no enteras.
- **Pasos:** desplegar con cada juego de casillas.
- **Resultado esperado:** DESPLIEGUE_INVALIDO en todos los casos, sin lanzar.
- **Evidencia:** `tests/evidence/<fecha>/TC-502/casillas-invalidas.json`.
