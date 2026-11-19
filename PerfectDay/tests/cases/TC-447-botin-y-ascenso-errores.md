---
id: TC-447
type: test
title: "Opciones, unidades y atributos no válidos en botín y ascenso"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/loot.test.ts]
---

# TC-447 — Opciones, unidades y atributos no válidos en botín y ascenso

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** la misma configuración de prueba de TC-446.
- **Pasos:** elegir opciones inexistentes, sin unidad o con una unidad desconocida; asignar atributos no ofrecidos o a otra unidad.
- **Resultado esperado:** OPCION_DESCONOCIDA, FALTA_UNIDAD, UNIDAD_DESCONOCIDA, ATRIBUTO_NO_OFRECIDO y FASE_INCORRECTA.
- **Evidencia:** `tests/evidence/<fecha>/TC-447/codigos.json`.
