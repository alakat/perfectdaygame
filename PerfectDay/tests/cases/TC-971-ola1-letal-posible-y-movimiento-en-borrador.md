---
id: TC-971
type: test
title: "Letal posible: tramos sólido y rayado, marca distinta de la calavera y «Puede derribarlo», también con el movimiento en borrador"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, combate, d-6, d-8]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/game/prevision.ts]
  related: [DEC-095, DEC-096, DEC-053, DEC-086]
---

# TC-971 — Letal posible: tramos sólido y rayado, marca distinta de la calavera y «Puede derribarlo», también con el movimiento en borrador

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejoras D-6 y D-8 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación: el Asesino a dos casillas de un Acechador con la vida completa.
- **Pasos:** mover una casilla (queda en borrador); elegir «Daga envenenadora»; señalar al Acechador.
- **Resultado esperado:** con el movimiento aún sin enviar, su barra enseña un tramo sólido igual al daño mínimo y uno rayado hasta lo normal (p90, sin pasar de su vida), y una marca con borde discontinuo e interrogación, distinta de la calavera segura; el bocadillo dice «Puede derribarlo (N %)» y «Quita entre A y B PV (lo normal: C–D)», sin línea de acierto.
- **Con las reglas v2 (DEC-096, daño sin tiradas):** el mismo golpe no derriba: un solo tramo sólido igual al daño, ningún tramo rayado ni marca letal, «Quita N PV» y «Lo deja en X PV». El spec comprueba la variante del conjunto de reglas activo; las capturas de v2 llevan el prefijo `o2-`.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-971/` y copia en `okf/arte/exp-arte/o1c-TC-971-*.png`.
