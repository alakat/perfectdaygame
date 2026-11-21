---
id: TC-601
type: test
title: "Sendas completas en el modo clásico"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [packages/senda/test/runs-v2.test.ts]
  related: [DEC-056]
---

# TC-601 — Sendas completas en el modo clásico

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[HU-053]]
- **Datos de prueba:** 100 sendas (semillas 1 a 100) sin muerte permanente, con acciones legales al azar y playBattle.
- **Pasos:** Jugar cada senda hasta el final.
- **Resultado esperado:** Ninguna excepción; todas terminan en victoria o derrota; resumen de fases, caídas y plazas compradas.
- **Evidencia:** `tests/evidence/<fecha>/TC-601/` (sendas-clasico.json)
