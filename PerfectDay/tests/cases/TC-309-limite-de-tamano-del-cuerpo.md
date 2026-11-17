---
id: TC-309
type: test
title: "Un cuerpo de petición demasiado grande se rechaza con 413"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, REQ-023]
  depends_on: [DS-006]
  related: [DEC-037]
---

# TC-309 — Un cuerpo de petición demasiado grande se rechaza con 413

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts)
- **Trazabilidad:** [[HU-017]], [[REQ-023]] · [[DEC-037]] · [[ESP-006]]
- **Datos de prueba:** Paquete válido con una descripción de 40 KiB (límite 32 KiB). Data sets: [[DS-006]].
- **Pasos:** POST /units con el paquete grande y después con uno normal.
- **Resultado esperado (camino feliz):** El paquete normal se publica (201).
- **Resultado esperado (camino de error):** 413 con `{ code: "CUERPO_DEMASIADO_GRANDE" }`.
- **Evidencia:** `tests/evidence/<fecha>/TC-309/` (`http.log`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
