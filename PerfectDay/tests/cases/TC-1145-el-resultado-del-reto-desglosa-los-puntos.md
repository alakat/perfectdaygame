---
id: TC-1145
type: test
title: "El resultado del reto desglosa los puntos y suman el total"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, reto, a-21]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-reto-puzles.spec.ts, apps/client/src/ui/RetoDiario.tsx]
  related: [DEC-114]
---

# TC-1145 — El resultado del reto desglosa los puntos y suman el total

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** A-21.
- **Datos de prueba:** Reto del día 2026-11-20 jugado con «IA juega por mí».
- **Pasos:** Jugar hasta el fin y leer el desglose.
- **Resultado esperado:** Tabla de desglose visible; la suma de sus líneas es `data-puntos`.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1145/`; `okf/arte/exp-arte/o4-TC-1145-01-reto-desglose.png`.
