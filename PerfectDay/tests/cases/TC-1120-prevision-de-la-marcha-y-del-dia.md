---
id: TC-1120
type: test
title: "Previsión de la marcha y del día perfecto desde el núcleo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, prevision, a-17, a-18]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [packages/senda/test/ola4-prevision.test.ts, packages/senda/src/prevision.ts, packages/senda/src/core.ts]
  related: [DEC-112, DEC-079, DEC-065]
---

# TC-1120 — Previsión de la marcha y del día perfecto desde el núcleo

- **Tipo:** camino feliz y alternativo (marcha sin cierres)
- **Nivel:** unitario (Vitest, packages/senda)
- **Historia de usuario o requisito:** A-17 y A-18 de `okf/plan/ANALISIS-feedback-y-dano.md` (patrón «previsión desde el núcleo»).
- **Datos de prueba:** Sendas nuevas de La Guardia con el reloj al final del día, la última acampada lejos y el día en curso preparado.
- **Pasos:** `previewMarch(ctx, run, Llegada.tramos)` frente a `applyAction(elegirParada)` real; `perfectDayProgress` con días cumplidos, en curso y rotos.
- **Resultado esperado:** Los cierres de día previstos coinciden con los eventos de la marcha real (sin mal encuentro); un cierre perfecto da las provisiones de la configuración; 0 o 1 tramo a media mañana no cierran nada; el progreso usa la regla única `isPerfectDay`.
- **Evidencia:** `tests/evidence/<fecha>/TC-1120/prevision-marchas.json`.
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
