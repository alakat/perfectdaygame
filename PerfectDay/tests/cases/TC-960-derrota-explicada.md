---
id: TC-960
type: test
title: "Derrota: el fin de batalla dice ante quién y dónde termina la senda"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, senda, a-07]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, apps/client/src/game/senda/tras.ts, apps/client/src/ui/senda/Batalla.tsx, apps/client/src/ui/senda/Fases.tsx]
  related: [DEC-080, DEC-079]
---

# TC-960 — Derrota: el fin de batalla dice ante quién y dónde termina la senda

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-07 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla perdida ya jugada e inyectada con su registro.
- **Pasos:** continuar; pasar a «Tras la batalla»; pulsar «Continuar».
- **Resultado esperado:** «Tras la batalla» dice «La senda termina aquí: caíste ante X en la etapa N del acto M.» (de `batallaResuelta`); el fin de la senda se titula «La senda termina aquí» con «Derrota: caíste ante X…» y la palabra «Derrota» sale una sola vez.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-960/` y copia en `okf/arte/exp-arte/o1s-TC-960-*.png`.
