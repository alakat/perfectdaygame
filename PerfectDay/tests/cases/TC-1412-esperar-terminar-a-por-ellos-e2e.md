---
id: TC-1412
type: test
title: "Esperar y Terminar explican su diferencia; «¡A por ellos!» da probabilidad y premio (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola6-hallazgos.spec.ts, apps/client/src/ui/ActionPanel.tsx, apps/client/src/ui/combate/acciones.ts]
  related: [DEC-092, DEC-121]
---

# TC-1412 — Esperar y Terminar explican su diferencia; «¡A por ellos!» da probabilidad y premio (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** batalla `escenario()` con el Asesino activo y sin rivales al alcance.
- **Pasos:** mirar el menú sin actuar; mover (borrador) y volver a mirar.
- **Resultado esperado:** sin actuar: «suma N UT», «sin actuar: como Esperar», «N %: 1 paso extra» y sus explicaciones en el title; tras mover, Terminar «no suma UT» y 0 UT; el menú cabe sin scroll.
- **Evidencia:** `tests/evidence/<fecha>/OLA6/TC-1412/`; copia `okf/arte/exp-arte/o6-TC-1412-*.png`.
