---
id: TC-1421
type: test
title: "Un guardado v2 con ultimaAcampada se rechaza con VERSION"
status: vigente
tags: [test, error-path, nivel-unitario, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [packages/senda/test/sin-plazo.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1421 — Un guardado v2 con ultimaAcampada se rechaza con VERSION

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda.json real; senda nueva (versión 3) y la misma con `version: 2` y `ultimaAcampada: 0`. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real).
- **Pasos:** `parseRun` de la senda nueva serializada y de la versión 2.
- **Resultado esperado:** La nueva se lee (versión 3, sin `ultimaAcampada`); la de la versión 2 da `{ ok: false, code: "VERSION" }`.
- **Evidencia:** `tests/evidence/<fecha>/TC-1421/` (guardado-v2.json).
