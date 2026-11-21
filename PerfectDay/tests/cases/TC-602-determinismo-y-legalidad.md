---
id: TC-602
type: test
title: "Determinismo y legalActions frente a applyAction"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-041, ESP-012]
  implemented_by: [packages/senda/test/runs-v2.test.ts]
  related: [DEC-054]
---

# TC-602 — Determinismo y legalActions frente a applyAction

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[HU-041]]
- **Datos de prueba:** Semillas 1 a 5 en los dos modos (determinismo); 20 sendas por modo ganando las batallas (legalidad).
- **Pasos:** Jugar dos veces cada senda con las mismas acciones; aplicar cada acción legal de cada estado.
- **Resultado esperado:** La misma semilla y acciones dan la misma senda serializada; toda acción de legalActions (comprarPlaza incluida) es aceptada por applyAction.
- **Evidencia:** `tests/evidence/<fecha>/TC-602/` (legalidad.json)
