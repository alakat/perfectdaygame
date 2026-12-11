---
id: TC-1346
type: test
title: "[error] Una senda guardada con actos cortos no se carga con los actos largos"
status: vigente
tags: [test, error-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123]
  implemented_by: [packages/senda/src/score.ts]
  depends_on: [DS-OLA7]
---

# TC-1346 — [error] Una senda guardada con actos cortos no se carga con los actos largos

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]].
- **Datos de prueba:** La senda corta de TC-1345 y el senda.json actual. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** parseRun con el contexto actual, también con la huella de configuración actual.
- **Resultado esperado:** Devuelve `ACTOS_DISTINTOS` sin lanzar y sin tocar el texto.
- **Evidencia:** `tests/evidence/<fecha>/TC-1346/`.
