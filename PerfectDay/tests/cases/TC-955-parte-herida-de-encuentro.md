---
id: TC-955
type: test
title: "Herida de un encuentro: el parte dice a qué unidad y sus PV antes → después"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, senda, a-03]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, apps/client/src/game/senda/parte.ts]
  related: [DEC-079, DEC-061]
---

# TC-955 — Herida de un encuentro: el parte dice a qué unidad y sus PV antes → después

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-03 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda ante la encrucijada «El puente roto» (se buscan semillas).
- **Pasos:** elegir «Vadear»; leer el parte; pulsar «Entendido».
- **Resultado esperado:** parte en modo leer con «<nombre>: PV A → B de MAX (−D por la herida)» de la unidad sorteada por el núcleo (evento `pvCambiados`), en tono malo; el guardado tiene esos PV.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-955/` y copia en `okf/arte/exp-arte/o1s-TC-955-*.png`.
