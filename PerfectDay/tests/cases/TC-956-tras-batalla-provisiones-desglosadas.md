---
id: TC-956
type: test
title: "Tras la batalla: provisiones desglosadas y a la vista junto al botín"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, senda, a-04]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, packages/senda/src/battle.ts, packages/senda/src/types.ts, apps/client/src/game/senda/tras.ts, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-060, DEC-071, DEC-079]
---

# TC-956 — Tras la batalla: provisiones desglosadas y a la vista junto al botín

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-04 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla ganada ya jugada con `playBattle` e inyectada con su registro (`batallaTerminada`).
- **Pasos:** continuar; pasar de la partida terminada a «Tras la batalla».
- **Resultado esperado:** con el botín en pantalla y el informe detallado plegado, la lista de consecuencias está visible y fuera de cualquier desplegable; «Provisiones +N (ahora M): batalla +B · rapidez +R (máximo…)» coincide con el evento `recompensaBatalla` de la crónica (base + rapidez + reliquias + nocturno = total).
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-956/` y copia en `okf/arte/exp-arte/o1s-TC-956-*.png`.
