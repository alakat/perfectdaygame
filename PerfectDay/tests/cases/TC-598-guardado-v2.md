---
id: TC-598
type: test
title: "Guardado versión 2"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-048, ESP-012]
  implemented_by: [packages/senda/test/v2-guardado.test.ts]
  related: [DEC-054]
---

# TC-598 — Guardado versión 2

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[HU-048]]
- **Datos de prueba:** 20 sendas en fases distintas (enFase y sendas al azar) en los dos modos; un guardado v1 construido a mano.
- **Pasos:** serializeRun y parseRun; parseRun de un guardado con version 1, 3 o sin versión.
- **Resultado esperado:** La ida y vuelta conserva el estado (version 2); los guardados que no son version 2 dan VERSION.
- **Evidencia:** `tests/evidence/<fecha>/TC-598/` (ida-y-vuelta.json y version.json)
