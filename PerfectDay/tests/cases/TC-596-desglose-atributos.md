---
id: TC-596
type: test
title: "Desglose de atributos por origen"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, ESP-012]
  implemented_by: [packages/senda/test/v2-interfaz.test.ts]
  related: [DEC-079]
---

# TC-596 — Desglose de atributos por origen

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[HU-062]]
- **Datos de prueba:** 50 sendas al azar con el senda.json real (estados cada 7 pasos); una unidad con cicatriz, reliquia y aflicción.
- **Pasos:** attrBreakdown sin luz y con cada luz para cada unidad y atributo.
- **Resultado esperado:** efectivo coincide siempre con unitAttrs; los ajustes llevan causa y origen (cicatriz con su id, reliquia, aflicción y afinidad con null; ninguno de causa «vigilia»); la base no incluye la cicatriz; sin luz no hay afinidad.
- **Evidencia:** `tests/evidence/<fecha>/TC-596/` (desglose-50-sendas.json y desglose-con-origenes.json)
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
