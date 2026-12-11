---
id: TC-961
type: test
title: "Empate: cuenta como derrota y se explica"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, senda, a-07]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, apps/client/src/game/senda/tras.ts, apps/client/src/ui/senda/Batalla.tsx, apps/client/src/ui/senda/Fases.tsx]
  related: [DEC-080, DEC-079]
---

# TC-961 — Empate: cuenta como derrota y se explica

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-07 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla ya jugada cuyo registro termina con `MatchEnded` sin vencedor (empate del núcleo de reglas).
- **Pasos:** continuar; pasar a «Tras la batalla»; pulsar «Continuar».
- **Resultado esperado:** título «Empate: cuenta como derrota», «La senda termina aquí: empataste con X en la etapa N del acto M.» y la nota de que un empate termina la senda igual que una derrota; el fin de la senda dice «Empate, que cuenta como derrota: empataste con X…».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-961/` y copia en `okf/arte/exp-arte/o1s-TC-961-*.png`.
