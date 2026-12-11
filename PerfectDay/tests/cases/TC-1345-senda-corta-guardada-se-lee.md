---
id: TC-1345
type: test
title: "Una senda guardada con actos de 4 etapas se lee con su propia configuración"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123]
  implemented_by: [packages/senda/src/score.ts, packages/senda/src/curaciones.ts]
  depends_on: [DS-OLA7]
---

# TC-1345 — Una senda guardada con actos de 4 etapas se lee con su propia configuración

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]].
- **Datos de prueba:** Configuración con `actos[].etapas = 4`; semilla 7; guardado sin el campo `curacionesActo`. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Serializar la senda corta y leerla con su configuración; quitar `curacionesActo` y volver a leerla.
- **Resultado esperado:** Se lee igual, con la misma estructura; sin el campo nuevo cuenta como 0 y tiene acciones legales.
- **Evidencia:** `tests/evidence/<fecha>/TC-1345/`.
