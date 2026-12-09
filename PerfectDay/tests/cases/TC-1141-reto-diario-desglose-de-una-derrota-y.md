---
id: TC-1141
type: test
title: "Reto diario: desglose de una derrota y de una victoria lenta"
status: vigente
tags: [test, camino-alternativo, nivel-unitario, ola4, reto, a-21]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-reto-puzles.test.ts, apps/client/src/game/dailyChallenge.ts]
  related: [DEC-114]
---

# TC-1141 — Reto diario: desglose de una derrota y de una victoria lenta

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-21.
- **Datos de prueba:** Derrota con 2 bajas; victoria en 250 UT; derrota sin bajas.
- **Pasos:** `desglosePuntuacion` con cada uno.
- **Resultado esperado:** Derrota: una sola línea con las bajas causadas; victoria lenta sin puntos negativos; derrota sin bajas, 0; siempre suma `challengeScore`.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
