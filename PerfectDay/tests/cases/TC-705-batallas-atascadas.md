---
id: TC-705
type: test
title: "Batallas atascadas con playBattle"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/runs-r2.test.ts]
  related: [DEC-068]
---

# TC-705 — Batallas atascadas con playBattle

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** las 300 primeras batallas de sendas al azar (semillas alternando los dos modos) con plantillas, asaltos y ascensiones.
- **Pasos:** battleSetup y playBattle de cada batalla.
- **Resultado esperado:** menos del 1 % de las batallas se atascan.
- **Evidencia:** `tests/evidence/<fecha>/TC-705/` (atascadas.json)
