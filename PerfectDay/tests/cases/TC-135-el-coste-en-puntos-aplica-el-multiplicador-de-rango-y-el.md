---
id: TC-135
type: test
title: "El coste en puntos aplica el multiplicador de rango y el point-buy calibrado"
status: vigente
tags: [test, hu, happy-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-018, REQ-024]
  depends_on: [DS-006, DS-007]
---

# TC-135 — El coste en puntos aplica el multiplicador de rango y el point-buy calibrado

- **Tipo:** camino feliz
- **Nivel:** unitario + integración (Vitest: packages/content/src/pointBuy.test.ts y apps/server/test/units.test.ts)
- **Historia de usuario:** [[HU-018]] — Calcular el coste en puntos con point-buy
- **Requisitos:** [[REQ-024]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Las 8 unidades originales del catálogo migrado; catálogo serializado como lo recibe el cliente (GET /catalog); paquete `unit-bundle-hechicera.json`.
- **Pasos:** Calcular `costBreakdown` en el catálogo y en su copia JSON; POST /units/validate y `validateUnitBundle` en el cliente con el catálogo de GET /catalog.
- **Resultado esperado:** El desglose suma exactamente el total; mismo mínimo y mismo desglose en cliente y servidor (una sola implementación, DEC-038); sin `rules.pointBuy` el cálculo falla con error claro; un hechizo inservible no abarata la unidad. El coste final por rango (base × multiplicador) lo cubre `unitCost` de protocol (F3).
- **Evidencia:** `tests/evidence/<fecha>/TC-135/` (`desgloses.json`, `servidor-vs-cliente.json`, `http.log`).
- **Estado:** implementado en F4 (carril S, 2026-11-17).
