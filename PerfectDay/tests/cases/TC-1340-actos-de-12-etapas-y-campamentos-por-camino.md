---
id: TC-1340
type: test
title: "Actos de 12 etapas con el límite de campamentos garantizado por el generador"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123, DEC-124]
  implemented_by: [packages/senda/src/map.ts, packages/content/data/senda.json]
  depends_on: [DS-OLA7]
---

# TC-1340 — Actos de 12 etapas con el límite de campamentos garantizado por el generador

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, packages/senda/test/ola7-senda-larga.test.ts)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]], [[DEC-124]].
- **Datos de prueba:** senda.json real; semillas 1 a 300; compañía «guardia». Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Crear 300 sendas y recorrer todos los caminos de cada acto (DFS) contando campamentos, combates y paradas seguidas sin combate.
- **Resultado esperado:** Cada acto tiene 12 etapas más el jefe; todo camino pasa por entre `curaciones.campamentosPorCamino[0]` y `[1]` campamentos (hoy, exactamente 1); se siguen cumpliendo las reglas 4 (nunca dos paradas sin combate seguidas) y 5 (al menos 2 combates).
- **Evidencia:** `tests/evidence/<fecha>/TC-1340/`.
