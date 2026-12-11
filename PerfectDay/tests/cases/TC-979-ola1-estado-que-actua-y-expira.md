---
id: TC-979
type: test
title: "Un estado que actúa y que expira se ve y el registro dice cuál fue, también sin animaciones y con movimiento reducido"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-e2e, exp-ola1, combate, a-08]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/board/Board.ts, apps/client/src/game/rotulos.ts, apps/client/src/game/combatLog.ts, packages/rules-core/src/match.ts]
  related: [DEC-079, DEC-042, DEC-084]
---

# TC-979 — Un estado que actúa y que expira se ve y el registro dice cuál fue, también sin animaciones y con movimiento reducido

- **Tipo:** camino feliz y alternativos
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora A-08 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación: el Mago con «Marchito» (termina en la UT 2) y «Veneno fuerte» (actúa en la UT 2).
- **Pasos:** terminar la activación del Asesino; desplegar el registro. Repetir sin animaciones (`anim=0`) y con `prefers-reduced-motion`.
- **Resultado esperado:** sale el rótulo «Fin de Marchito» sobre el Mago y su icono desaparece de junto a la mini; el veneno le quita vida (barra roja); el registro dice «Mago pierde N PV por Veneno fuerte» y «Mago se libra de Marchito», nunca «un estado alterado»; sin animaciones no hay rótulos y el registro lo cuenta igual; con movimiento reducido el rótulo sale y la partida sigue.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-979/` y copia en `okf/arte/exp-arte/o1c-TC-979-*.png`.
