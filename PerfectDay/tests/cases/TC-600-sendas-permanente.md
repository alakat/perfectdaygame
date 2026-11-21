---
id: TC-600
type: test
title: "Sendas completas con muerte permanente"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-053, ESP-012]
  implemented_by: [packages/senda/test/runs-v2.test.ts]
  related: [DEC-080]
---

# TC-600 — Sendas completas con muerte permanente

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[HU-052]], [[HU-053]]
- **Datos de prueba:** 100 sendas (semillas 1 a 100, compañías iniciales alternadas) con acciones legales al azar sin abandonar y batallas con playBattle.
- **Pasos:** Jugar cada senda hasta el final.
- **Resultado esperado:** Ninguna excepción; todas terminan en victoria o derrota; el modo no cambia; no hay unidadCaida y toda unidadMuerta es por muerte permanente; resumen de fases, muertes y plazas compradas.
- **Evidencia:** `tests/evidence/<fecha>/TC-600/` (sendas-permanente.json)
