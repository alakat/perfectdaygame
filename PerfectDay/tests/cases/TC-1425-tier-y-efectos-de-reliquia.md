---
id: TC-1425
type: test
title: "Tier de reliquia y efectos nuevos en el esquema"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-133, ESP-015]
  implemented_by: [packages/content/src/senda-v2.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1425 — Tier de reliquia y efectos nuevos en el esquema

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-133]] y [[ESP-015]] §9.
- **Datos de prueba:** senda.json real y copias mutadas (sin `tier`, `tier` inválido, `encargo`, efectos vacíos, efectos nuevos, aflicción inexistente). Dataset: [[DS-OLA7]].
- **Pasos:** Validar con `parseSendaConfig` el senda.json real y cada copia.
- **Resultado esperado:** las 32 reliquias originales son `tier: "B"` y todas tienen un Tier válido (C, B, A o S); sin `tier` o con uno inválido se rechaza; `efectos: []` solo valida con `encargo: true`; la familia `mercado` y los efectos `precioMercado`, `quitaAfliccionTrasBatalla`, `afliccionAlEmpezar` y `sinCicatrices` validan; `afliccionAlEmpezar` con una aflicción inexistente se rechaza.
- **Evidencia:** `tests/evidence/<fecha>/TC-1425/` (tier-y-efectos-nuevos.json).
