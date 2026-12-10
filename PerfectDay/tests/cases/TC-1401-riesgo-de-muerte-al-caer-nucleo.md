---
id: TC-1401
type: test
title: "En el modo clásico el núcleo dice qué malheridas mueren si caen (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [packages/senda/test/ola6-hallazgos.test.ts, packages/senda/src/prevision.ts, packages/senda/src/core.ts, packages/senda/src/stops.ts]
  related: [DEC-080, DEC-079]
---

# TC-1401 — En el modo clásico el núcleo dice qué malheridas mueren si caen (unitario)

- **Tipo:** camino feliz, alternativo y error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** senda clásica en el despliegue de la primera parada: u1 a 1 PV con las cicatrices llenas, u2 a 1 PV sin cicatrices; senda con muerte permanente.
- **Pasos:** `fallRisks` en el despliegue; resolver la batalla con u1 caída.
- **Resultado esperado:** u1 «muerte», u2 «cicatriz», el resto nada; coincide con `malheridas`; u1 muere al caer (`unidadMuerta`); con muerte permanente o fuera del despliegue, vacío.
- **Evidencia:** `tests/evidence/<fecha>/TC-1401/riesgos.json`.
