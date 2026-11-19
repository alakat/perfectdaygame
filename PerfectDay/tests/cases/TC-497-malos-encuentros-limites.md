---
id: TC-497
type: test
title: "Límites de los malos encuentros"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [packages/senda/test/bad.test.ts]
---

# TC-497 — Límites de los malos encuentros

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** como TC-496, con maxPorActo cargado, el Brasero, un campamento, sin provisiones, PV a 1 y un guardado en fase malEncuentro.
- **Pasos:** marchar de noche y acampar en cada situación; vencer a un jefe; guardar y cargar.
- **Resultado esperado:** no más de maxPorActo por acto y el contador vuelve a 0 tras el jefe; el Brasero y el campamento no tienen riesgo; la opción impagable no está disponible y queda otra; herir no baja de 1 PV; descansoSinCura deja el descanso sin cura; el guardado se recupera sin repetir el sorteo.
- **Evidencia:** `tests/evidence/<fecha>/TC-497/guardado-mal-encuentro.json`.
