---
id: TC-1413
type: test
title: "Sin jerga en los textos de combate (E2E)"
status: vigente
tags: [test, happy-path, error, nivel-e2e, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola6-hallazgos.spec.ts, apps/client/src/game/combatLog.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-084]
---

# TC-1413 — Sin jerga en los textos de combate (E2E)

- **Tipo:** camino feliz y error (rechazo)
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** batalla `escenario()`; práctica con `rechazar=Wait`; hot-seat.
- **Pasos:** esperar y dejar actuar a la IA; pulsar Esperar con el rechazo de prueba; abrir un hot-seat.
- **Resultado esperado:** el registro y la unidad activa no llevan coordenadas, ids, códigos ni «bando A/B»; el rechazo dice «No se puede: …» sin el código (que va en data-motivo); el turno nombra el bando por su color.
- **Evidencia:** `tests/evidence/<fecha>/OLA6/TC-1413/`; copia `okf/arte/exp-arte/o6-TC-1413-*.png`.
