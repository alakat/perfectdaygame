---
id: TC-501
type: test
title: "Despliegue manual"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/deploy.test.ts]
---

# TC-501 — Despliegue manual

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** contexto lineal de prueba con tres plazas fijadas en el test; casillas de la zona A del mapa de la primera batalla.
- **Pasos:** desplegar con casillas en otro orden de unidades; desplegar sin casillas.
- **Resultado esperado:** las casillas se guardan en pendiente y llegan a battleSetup con las unidades en el orden dado; sin casillas se usa autoDeploy.
- **Evidencia:** `tests/evidence/<fecha>/TC-501/despliegue-manual.json`.
