---
id: TC-1128
type: test
title: "El inicio de La Senda explica cómo se juega y abre todas las reglas"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, inicio, a-11, a-22]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-nueva-senda.spec.ts, apps/client/src/ui/senda/Inicio.tsx, apps/client/src/game/senda/reglasSenda.ts]
  related: [DEC-110, DEC-117]
---

# TC-1128 — El inicio de La Senda explica cómo se juega y abre todas las reglas

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** A-11 (parte: la senda se explica al empezar).
- **Datos de prueba:** Sin senda guardada ni crónica.
- **Pasos:** Abrir `/?modo=senda` → leer «Cómo se juega» → «Todas las reglas» → Esc.
- **Resultado esperado:** Cinco puntos (qué es La Senda, reloj, luz, día perfecto y modos) con cifras de la configuración; «Todas las reglas» abre el popup de reglas y Esc lo cierra.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1128/`; `okf/arte/exp-arte/o4-TC-1128-*.png`.
