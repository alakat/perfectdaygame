---
id: TC-455
type: test
title: "Guardado dañado, de otra versión y de otra configuración"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/save.test.ts]
---

# TC-455 — Guardado dañado, de otra versión y de otra configuración

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** texto no JSON, JSON truncado, objeto sin campos (solo `version: 2`), un guardado de la versión 1 y una configuración con un número cambiado.
- **Pasos:** llamar a parseRun con cada uno.
- **Resultado esperado:** FORMATO, VERSION y CONFIG_DISTINTA sin lanzar; el guardado bueno se lee.
- **Evidencia:** `tests/evidence/<fecha>/TC-455/codigos.json`.
