---
id: TC-603
type: test
title: "Rival tipo: el soldado de rango 1"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-064, ESP-012]
  implemented_by: [packages/senda/test/v2-interfaz.test.ts]
  related: [DEC-079]
---

# TC-603 — Rival tipo: el soldado de rango 1

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-064]]
- **Datos de prueba:** senda.json real y una copia de la configuración; sendas en ascenso de semillas 4 y 5, con la unidad a rango 1 y a rango 3.
- **Pasos:** typicalRival, rivalCatalog y previewAscension(...).rivalTipo.
- **Resultado esperado:** unitId es rivales.rivalTipo, rank 1, attrs de rollRankAttrs con la semilla subSeed(0, «rival-tipo», id, 1) y pvMax con damageScale; mismo objeto en dos llamadas y mismo valor con otra configuración, otra senda o otro rango; rivalCatalog contiene el catálogo base y unit.rival_morralla y es el mismo objeto en dos llamadas.
- **Evidencia:** `tests/evidence/<fecha>/TC-603/` (rival-tipo.json)
