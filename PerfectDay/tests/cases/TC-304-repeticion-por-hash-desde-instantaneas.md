---
id: TC-304
type: test
title: "La repetición resuelve el catálogo por hash desde catalog_snapshots"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-022, REQ-039]
  related: [DEC-036]
---

# TC-304 — La repetición resuelve el catálogo por hash desde catalog_snapshots

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts)
- **Trazabilidad:** [[HU-022]], [[REQ-039]] · [[DEC-036]] · [[ESP-006]]
- **Datos de prueba:** Registro de la partida de TC-303 (unidad publicada en el ejército de Bruno); `CatalogService` nuevo sin caché sobre la misma base de datos.
- **Pasos:** `replayRecord(registro, snapshotResolver(...))`; repetir con el hash del registro cambiado por uno desconocido.
- **Resultado esperado (camino feliz):** La repetición reproduce la partida (mismos eventos y estado) con el catálogo de la instantánea.
- **Resultado esperado (camino de error):** Hash desconocido → `CATALOGO_NO_DISPONIBLE`, sin estado parcial.
- **Evidencia:** `tests/evidence/<fecha>/TC-304/` (`repeticion.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
