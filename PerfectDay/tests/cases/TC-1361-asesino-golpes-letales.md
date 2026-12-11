---
id: TC-1361
type: test
title: "PEND-EXP-CARTUCHO: golpes de asesino que derriban de un golpe, antes y después"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [PEND-EXP-CARTUCHO, DEC-085, DEC-127]
  implemented_by: [packages/content/data/senda.json, apps/sim/src/asesino.ts]
  depends_on: [DS-OLA7]
---

# TC-1361 — P-18: golpes de asesino que derriban de un golpe, antes y después

- **Tipo:** camino feliz
- **Nivel:** simulación (apps/sim/src/asesino.ts)
- **Requisito:** [[PEND-EXP-CARTUCHO]] (los asesinos derriban de un golpe casi siempre); decisiones [[DEC-085]], [[DEC-127]].
- **Datos de prueba:** 40 sendas de «cauto» por compañía inicial con la senda.json de antes y con la nueva. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** `pnpm --filter @perfectday/sim asesino 40 cauto` (y con PD_SENDA_JSON=<antes>).
- **Resultado esperado:** Baja la parte de golpes que derriban de un golpe, en el asesino propio y en el rival; los que quedan son contra objetivos de 30 PV (ver tests/data/ola7-calibracion.md).
- **Evidencia:** `tests/evidence/<fecha>/TC-1361/`.
