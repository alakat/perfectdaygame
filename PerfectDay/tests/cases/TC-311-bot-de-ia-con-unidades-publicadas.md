---
id: TC-311
type: test
title: "El bot de IA juega con la instantánea de catálogo y puede usar unidades publicadas"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-031, REQ-040]
  depends_on: [DS-006]
  related: [DEC-036]
---

# TC-311 — El bot de IA juega con la instantánea de catálogo y puede usar unidades publicadas

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts)
- **Trazabilidad:** [[HU-031]], [[REQ-040]] · [[DEC-036]] · [[ESP-006]]
- **Datos de prueba:** Unidad publicada antes de crear una sala contra la IA; fábrica de bot de prueba que registra el catálogo recibido. Data sets: [[DS-006]].
- **Pasos:** Crear la sala contra la IA y esperar a EJERCITOS.
- **Resultado esperado (camino feliz):** El bot recibe exactamente la instantánea de la preparación, que contiene la unidad publicada (randomArmy elige entre todas sus unidades).
- **Resultado esperado (camino de error):** Sin instantánea (salas de F3 construidas sin CatalogService) el bot usa el catálogo base, como antes.
- **Evidencia:** `tests/evidence/<fecha>/TC-311/` (`http.log`, `ana.log`, `catalogo-bot.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
