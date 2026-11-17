---
id: TC-305
type: test
title: "Solo el autor publica versiones nuevas de su unidad"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, REQ-023]
  depends_on: [DS-006]
  related: [DEC-037]
---

# TC-305 — Solo el autor publica versiones nuevas de su unidad

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts)
- **Trazabilidad:** [[HU-017]], [[REQ-023]] · [[DEC-037]] · [[ESP-006]]
- **Datos de prueba:** Unidad publicada por `ana305`; sesión de `bruno305`. Data sets: [[DS-006]].
- **Pasos:** PUT /units/:unitId como Bruno, PUT de una unidad inexistente, GET de sus versiones y PUT como Ana.
- **Resultado esperado (camino feliz):** Ana publica la versión 2 (201).
- **Resultado esperado (camino de error):** Bruno → 403 `NO_ES_AUTOR` y no se crea versión; unidad inexistente → 404 `UNIDAD_DESCONOCIDA` (PUT y GET versions).
- **Evidencia:** `tests/evidence/<fecha>/TC-305/` (`http.log`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
