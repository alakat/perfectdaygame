---
id: TC-1126
type: test
title: "El fin de la senda enseña la puntuación desglosada sin abrir la crónica"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, fin, a-20]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-senda-avisos.spec.ts, apps/client/src/ui/senda/Fases.tsx]
  related: [DEC-113]
---

# TC-1126 — El fin de la senda enseña la puntuación desglosada sin abrir la crónica

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** A-20.
- **Datos de prueba:** Senda nueva abandonada.
- **Pasos:** Continuar → Abandonar → fin de la senda.
- **Resultado esperado:** Desglose visible (una línea por concepto con cantidad o puntos, y el multiplicador del modo) con los puntos de `runScore`; la ventana «Crónica» sigue cerrada.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1126/`; `okf/arte/exp-arte/o4-TC-1126-*.png`.
