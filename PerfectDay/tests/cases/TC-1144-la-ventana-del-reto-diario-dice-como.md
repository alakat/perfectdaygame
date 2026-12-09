---
id: TC-1144
type: test
title: "La ventana del reto diario dice cómo se puntúa"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, reto, a-21]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-reto-puzles.spec.ts, apps/client/src/ui/RetoDiario.tsx]
  related: [DEC-114, DEC-094]
---

# TC-1144 — La ventana del reto diario dice cómo se puntúa

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** A-21.
- **Datos de prueba:** Reto del día 2026-11-20.
- **Pasos:** Portada → RETO DIARIO.
- **Resultado esperado:** «Cómo se puntúa» a la vista, con las cifras de victoria, superviviente y baja en derrota de `PUNTOS`.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1144/`; `okf/arte/exp-arte/o4-TC-1144-01-reto-como-se-puntua-1280.png` y `-960.png`.
