---
id: TC-969
type: test
title: "El registro y los rótulos del tablero nombran los estados y los tres momentos del ataque preparado"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola1, combate, a-08, p-11]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [apps/client/test/exp-ola1-combate.test.ts, apps/client/src/game/combatLog.ts, apps/client/src/game/rotulos.ts, apps/client/src/ui/CombatLog.tsx, packages/rules-core/src/events.ts, packages/rules-core/src/match.ts, packages/rules-core/test/combat.test.ts, packages/rules-core/test/supports-states.test.ts]
  related: [DEC-079, DEC-084, DEC-009]
---

# TC-969 — El registro y los rótulos del tablero nombran los estados y los tres momentos del ataque preparado

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejoras A-08 y P-11 de la ola 1 de feedback al jugador.
- **Datos de prueba:** eventos de dominio fabricados (`StateApplied`, `StateTicked`, `StateCleared`, `SpellCast`, `PreparedAttackQueued`, `PreparedAttackCancelled`, `AttackResolved` preparado) sobre un duelo del catálogo real; eventos antiguos sin `stateId` ni `actionId`.
- **Pasos:** describir cada evento con `describeEvent` y pedir su rótulo con `rotuloDe`; en el núcleo, avanzar una partida con un estado periódico y con ataques preparados que se anulan.
- **Resultado esperado:** «X sufre Paralizado (Movimiento −3; 20 UT)», «X pierde 20 PV por Envenenado», «X se libra de Paralizado»; «X prepara Hacha contra Y: impactará en la UT 30»; «El ataque preparado de X (Hacha) no golpea: Y ya no está a su alcance» o «…cayó antes del impacto»; los eventos antiguos se describen sin inventar el estado; los rótulos son «Parálisis → Y», «Paralizado», «Fin de Paralizado», «Carga Hacha…», «¡Hacha impacta!» y «Hacha no golpea» con su motivo; el núcleo emite `stateId` en `StateTicked` y `StateCleared` y `actionId` en `PreparedAttackCancelled`.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-969/`.
