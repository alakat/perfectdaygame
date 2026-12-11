---
id: TC-1410
type: test
title: "La recompensa de la batalla se ve antes y durante la batalla (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola6-hallazgos.spec.ts, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-071, DEC-121]
---

# TC-1410 — La recompensa de la batalla se ve antes y durante la batalla (E2E)

- **Tipo:** camino feliz y alternativo (de noche)
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** despliegue de la primera parada de día y de noche; batalla `escenario()` con el Asesino activo.
- **Pasos:** abrir el despliegue; abrir la batalla y pasar el ratón por el chip de la recompensa.
- **Resultado esperado:** el despliegue dice «Ganar da hasta N provisiones», el bono de rapidez hasta su UT y el botín nocturno (sumado de noche); el chip «+N» coincide con `previewBattleReward` con las UT de la batalla; el chip sigue en una fila y el menú sin scroll.
- **Evidencia:** `tests/evidence/<fecha>/OLA6/TC-1410/`; copia `okf/arte/exp-arte/o6-TC-1410-*.png`.
