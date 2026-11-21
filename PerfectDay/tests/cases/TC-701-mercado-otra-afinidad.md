---
id: TC-701
type: test
title: "Mercado con un recluta de otra afinidad"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-044, ESP-012]
  implemented_by: [packages/senda/test/v2-economia.test.ts]
  related: [DEC-073]
---

# TC-701 — Mercado con un recluta de otra afinidad

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-044]]
- **Datos de prueba:** senda.json real; semillas 1 a 1 000 con las tres compañías iniciales y un mercado en cada acto.
- **Pasos:** marketPending y majorityAffinity.
- **Resultado esperado:** siempre hay al menos un recluta cuya afinidad es distinta de la mayoritaria de la compañía.
- **Evidencia:** `tests/evidence/<fecha>/TC-701/` (mercados.json)
