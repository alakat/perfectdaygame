---
id: TC-1360
type: test
title: "Recalibración de la senda larga con el simulador (reglas v2)"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-125, DEC-126]
  implemented_by: [packages/content/data/senda.json, packages/senda/src/bots/informe.ts]
  depends_on: [DS-OLA7]
---

# TC-1360 — Recalibración de la senda larga con el simulador (reglas v2)

- **Tipo:** camino feliz
- **Nivel:** simulación (apps/sim)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-125]], [[DEC-126]].
- **Datos de prueba:** 150 sendas por política y compañía, ronda 3, los dos modos, semillas 1 a 150 (ver tests/data/ola7-calibracion.md). Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** `pnpm --filter @perfectday/sim senda 150 1 todas 3 2026-12-12 --modo=permanente`.
- **Resultado esperado:** Los 35 indicadores medidos y presentados con su objetivo (reescalado donde depende de la longitud, DEC-126) en tests/data/ola7-calibracion.md; sin sendas con error ni batallas atascadas por encima del 1 %.
- **Evidencia:** `tests/evidence/<fecha>/TC-1360/`.
