---
id: TC-302
type: test
title: "GET /catalog sirve el catálogo vigente con ETag y se recalcula al publicar sin reiniciar"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, REQ-023, REQ-024]
  depends_on: [DS-006, DS-007]
  related: [DEC-036]
---

# TC-302 — GET /catalog sirve el catálogo vigente con ETag y se recalcula al publicar sin reiniciar

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts)
- **Trazabilidad:** [[HU-017]], [[REQ-023]], [[REQ-024]] · [[DEC-036]] · [[ESP-006]]
- **Datos de prueba:** Servidor real en memoria; usuaria del proveedor falso; `unit-bundle-valido.json` y `unit-bundle-coste-insuficiente.json`. Data sets: [[DS-006]], [[DS-007]].
- **Pasos:** GET /catalog (y con `If-None-Match`); POST /units válido; GET /catalog de nuevo.
- **Resultado esperado (camino feliz):** El hash de la respuesta es `catalogHash(catalog)` y la cabecera ETag; 304 con el ETag vigente; tras publicar, el hash cambia y la unidad aparece con su autor (las originales con `PerfectDay`).
- **Resultado esperado (camino de error):** POST /units con coste insuficiente → 422 y el hash del catálogo vigente no cambia.
- **Evidencia:** `tests/evidence/<fecha>/TC-302/` (`http.log`, `resultado.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
