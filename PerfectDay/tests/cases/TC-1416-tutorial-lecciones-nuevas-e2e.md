---
id: TC-1416
type: test
title: "Tutorial con el vocabulario nuevo y las lecciones 6 y 8 hasta «Tutorial completado» (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola6-hallazgos.spec.ts, apps/client/src/game/tutorial.ts, apps/client/src/ui/Tutorial.tsx]
  related: [DEC-052, DEC-098, DEC-100]
---

# TC-1416 — Tutorial con el vocabulario nuevo y las lecciones 6 y 8 hasta «Tutorial completado» (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** lecciones 6 y 8 con su semilla, sin animaciones ni pausa de la IA.
- **Pasos:** abrir el menú; jugar la lección 6 (peligro, mover fuera, Terminar) y la 8 (mover, «¡A por ellos!», terminar).
- **Resultado esperado:** ocho lecciones con «cola de turnos»; la intención del Goliath se ve; la guía avanza; la lección 8 cierra con «Tutorial completado» citando la intención, el peligro, los estados y «¡A por ellos!».
- **Evidencia:** `tests/evidence/<fecha>/OLA6/TC-1416/`; copia `okf/arte/exp-arte/o6-TC-1416-*.png`.
