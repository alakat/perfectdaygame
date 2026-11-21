---
id: TC-453
type: test
title: "Bordes de la luz: cruce de franja, suelo 1 y unidad sin afinidad declarada"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [packages/senda/test/light.test.ts]
---

# TC-453 — Bordes de la luz: cruce de franja, suelo 1 y unidad sin afinidad declarada

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** la configuración de prueba de TC-452 y una variante con afinidad por clase.
- **Pasos:** resolver una batalla de 50 UT que empieza en el tramo 18 (día) y termina en el 23 (ocaso); poner ATQ a 1 de noche; consultar afinidades sin entrada por unidad; cambiar solo pendiente.luz.
- **Resultado esperado:** la luz de la batalla es la de pendiente; suelo 1 tras la afinidad; clase y luego neutra; cambiar pendiente.luz cambia los attrs.
- **Evidencia:** `tests/evidence/<fecha>/TC-453/bordes.json`.
