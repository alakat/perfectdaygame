---
id: TC-978
type: test
title: "Un estado se ve al aplicarse y el registro lo nombra con su efecto; un hechizo lanzado dice sobre quién"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, combate, a-08]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/board/Board.ts, apps/client/src/game/rotulos.ts, apps/client/src/game/combatLog.ts]
  related: [DEC-079, DEC-084, DEC-089]
---

# TC-978 — Un estado se ve al aplicarse y el registro lo nombra con su efecto; un hechizo lanzado dice sobre quién

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720, animaciones al doble de duración)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora A-08 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación y tiradas elegidas para que el golpe no derribe al rival y el hechizo no falle.
- **Pasos:** con el Asesino, golpear al Acechador con «Daga envenenadora»; con el Mago, lanzarle «Proyectil mágico»; desplegar el registro.
- **Resultado esperado:** el pronóstico ya avisa «Aplica Envenenado»; al golpear sale el rótulo «Envenenado» sobre el rival (con destello y onda) y, al acabar, su icono queda junto a la mini; al lanzar sale «Proyectil mágico → Acechador» sobre el Mago; el registro dice «Acechador sufre Envenenado (pierde el 10 % de su vida cada 10 UT; 30 UT)» y «Mago lanza Proyectil mágico sobre Acechador (−100 PM)», con el icono de estado en su línea.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-978/` y copia en `okf/arte/exp-arte/o1c-TC-978-*.png`.
