---
id: TC-1344
type: test
title: "Curva de presupuesto rival por acto"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-125]
  implemented_by: [packages/senda/src/rival.ts]
  depends_on: [DS-OLA7]
---

# TC-1344 — Curva de presupuesto rival por acto

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-125]].
- **Datos de prueba:** senda.json real; semilla 5; plantilla de batalla con mult 1; día 1. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Calcular `stopBudget` en todas las paradas que no son jefe.
- **Resultado esperado:** El presupuesto es round(base + porActo[acto − 1] + porEtapa × (etapa − 1)).
- **Evidencia:** `tests/evidence/<fecha>/TC-1344/`.
