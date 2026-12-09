---
id: TC-1140
type: test
title: "Reto diario: reglas de puntuación y desglose generados de PUNTOS"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, reto, a-21]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-reto-puzles.test.ts, apps/client/src/game/dailyChallenge.ts]
  related: [DEC-114, DEC-043]
---

# TC-1140 — Reto diario: reglas de puntuación y desglose generados de PUNTOS

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-21 de `okf/plan/ANALISIS-feedback-y-dano.md`.
- **Datos de prueba:** `PUNTOS` de `dailyChallenge.ts`; victoria con 2 supervivientes en 62,4 UT.
- **Pasos:** `reglasPuntuacion()` y `desglosePuntuacion(r)`.
- **Resultado esperado:** Las reglas citan cada cifra de `PUNTOS`; el desglose (Victoria, supervivientes, rapidez) suma exactamente `challengeScore`.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
