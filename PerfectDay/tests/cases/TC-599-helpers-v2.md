---
id: TC-599
type: test
title: "Helpers de test de v2"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-072, ESP-012]
  implemented_by: [packages/senda/test/v2-helpers.test.ts]
---

# TC-599 — Helpers de test de v2

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-072]]
- **Datos de prueba:** Senda lineal del senda.json real.
- **Pasos:** newRun con opts, fakeOutcome con caidas y participantes, resolverAscensos, ganarParada y enFase.
- **Resultado esperado:** Cada helper hace lo que dice ESP-012 §8.2.
- **Evidencia:** `tests/evidence/<fecha>/TC-599/` (helpers.json)
