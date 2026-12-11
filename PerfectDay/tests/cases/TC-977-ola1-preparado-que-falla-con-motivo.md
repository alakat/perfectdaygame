---
id: TC-977
type: test
title: "Ataque preparado que no golpea: se ve y se dice por qué"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, combate, p-11]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/board/Board.ts, apps/client/src/game/rotulos.ts, apps/client/src/game/combatLog.ts]
  related: [DEC-042, DEC-018, DEC-086, DEC-127]
---

# TC-977 — Ataque preparado que no golpea: se ve y se dice por qué

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720, animaciones al doble de duración)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora P-11 de la ola 1 (queja de Miki: «falla de forma silenciosa»).
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación: el Goliath cargando contra un Acechador con tantos PV como quita la daga del Asesino (como mucho 40; desde [[DEC-127]] la daga quita 36 y ya no lo derribaba desde 40) al que el Asesino tiene al alcance, y otra carga contra un rival que está lejos.
- **Pasos:** con el Asesino, derribar al Acechador antes del impacto.
- **Resultado esperado:** al llegar la UT de cada carga sale sobre quien la preparó el rótulo «Hacha no golpea» con su motivo: «Acechador cayó antes del impacto» y «Hostigador ya no está a su alcance»; no sale ningún rótulo de impacto; no queda nadie cargando; el registro tiene «El ataque preparado de Goliath (Defensor) (Hacha) no golpea: Acechador cayó antes del impacto» y «El ataque preparado de Mago (Hacha) no golpea: Hostigador ya no está a su alcance».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-977/` y copia en `okf/arte/exp-arte/o1c-TC-977-*.png`.
