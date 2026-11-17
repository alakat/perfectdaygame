---
id: TC-314
type: test
title: "Las rutas de unidades con sesión exigen cookie y la validación no guarda"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, HU-024, REQ-023, REQ-038]
  depends_on: [DS-006, DS-007]
  related: [DEC-037]
---

# TC-314 — Las rutas de unidades con sesión exigen cookie y la validación no guarda

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts)
- **Trazabilidad:** [[HU-017]], [[HU-024]], [[REQ-023]], [[REQ-038]] · [[DEC-037]] · [[ESP-006]]
- **Datos de prueba:** Peticiones sin cookie; usuaria `ana314` con el paquete válido y el de coste insuficiente. Data sets: [[DS-006]], [[DS-007]].
- **Pasos:** POST /units, POST /units/validate, PUT /units/:id y GET /units/mine sin sesión; POST /units/validate con sesión.
- **Resultado esperado (camino feliz):** Con sesión, validate devuelve `ok`, `minCost` y desglose, y no cambia el catálogo ni guarda unidades.
- **Resultado esperado (camino de error):** Sin sesión → 401 `{ code: "NO_AUTENTICADO" }`; con coste insuficiente validate devuelve `ok: false` con el mismo `minCost`.
- **Evidencia:** `tests/evidence/<fecha>/TC-314/` (`http.log`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
