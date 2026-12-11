---
id: TC-1343
type: test
title: "[error] El límite de curaciones no se pasa en ninguna senda y vuelve a 0 tras el jefe"
status: vigente
tags: [test, error-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-124]
  implemented_by: [packages/senda/src/curaciones.ts, packages/senda/src/battle.ts]
  depends_on: [DS-OLA7]
---

# TC-1343 — [error] El límite de curaciones no se pasa en ninguna senda y vuelve a 0 tras el jefe

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-124]].
- **Datos de prueba:** 40 sendas con acciones legales al azar ganando todas las batallas. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Jugar las sendas y vigilar `curacionesActo` tras cada acción y al cambiar de acto.
- **Resultado esperado:** Ningún acto pasa de `curaciones.maxPorActo`; el contador vuelve a 0 al vencer al jefe.
- **Evidencia:** `tests/evidence/<fecha>/TC-1343/`.
