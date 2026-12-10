---
id: TC-1414
type: test
title: "Qué cuenta como participar y marca en quien ya ha participado (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola6-hallazgos.spec.ts, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-066, DEC-102]
---

# TC-1414 — Qué cuenta como participar y marca en quien ya ha participado (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** batalla `escenario()` con el Asesino junto al primer rival.
- **Pasos:** mirar la cola y la leyenda; atacar con la Daga envenenadora.
- **Resultado esperado:** antes nadie lleva la marca; la leyenda explica la regla; tras el ataque, la fila del Asesino lleva la marca de participación.
- **Evidencia:** `tests/evidence/<fecha>/OLA6/TC-1414/`; copia `okf/arte/exp-arte/o6-TC-1414-*.png`.
