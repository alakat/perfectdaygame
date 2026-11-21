---
id: TC-681
type: test
title: "Presupuesto, mínimo, máximo y escalado por día"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-plantillas.test.ts]
  related: [DEC-072]
---

# TC-681 — Presupuesto, mínimo, máximo y escalado por día

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real (semillas 1 a 1 000) y una configuración de prueba con presupuestoBase 30, presupuestoPorParada 3 y escaladoPorDia 0,1 (semillas 1 a 20, días 1 a 3).
- **Pasos:** generateRival de las paradas de combate.
- **Resultado esperado:** cada asalto entre 1 y unidadesMax[acto] unidades y el primero con al menos unidadesMin[acto]; el presupuesto es (base + por parada × (n − 1)) × mult × (1 + escaladoPorDia × (día − 1)); sin escalado, el mismo el día 1 y el día 3.
- **Evidencia:** `tests/evidence/<fecha>/TC-681/` (unidades-por-acto.json, presupuesto.json)
