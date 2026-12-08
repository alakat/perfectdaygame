---
id: TC-975
type: test
title: "Ataque preparado: la previsión dice en qué UT llegará el daño y, mientras carga, la unidad y su objetivo quedan marcados"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, combate, p-11, d-6]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/board/Board.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/game/combatLog.ts]
  related: [DEC-095, DEC-077, DEC-086]
---

# TC-975 — Ataque preparado: la previsión dice en qué UT llegará el daño y, mientras carga, la unidad y su objetivo quedan marcados

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejoras P-11 y D-6 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación: el Goliath activo junto a un Acechador y el Mago con su activación antes del impacto.
- **Pasos:** elegir «Hacha»; señalar al Acechador; confirmar; señalar la banda del ataque en la línea de tiempo; desplegar el registro.
- **Resultado esperado:** la barra del objetivo lleva la etiqueta «UT 9» y el bocadillo dice «No golpea ahora: impacta en la UT 9 (dentro de 8 UT) si sigue a tu alcance» y «Al impactar: quita…»; tras confirmar, el tablero enseña al Goliath cargando contra el Acechador con su casilla marcada; su banda llega hasta la UT 9 y, al señalarla, se señala al Goliath en el tablero; el registro dice «Goliath (Defensor) prepara Hacha contra Acechador: impactará en la UT 9».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-975/` y copia en `okf/arte/exp-arte/o1c-TC-975-*.png`.
