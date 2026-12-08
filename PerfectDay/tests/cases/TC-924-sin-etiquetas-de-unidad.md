---
id: TC-924
type: test
title: "Sin etiquetas «A1», «B2» en el tablero; nombres en registro, iniciativa y ventana"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, pendientes, p-08]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, apps/client/src/board/Board.ts, apps/client/src/game/combatLog.ts, apps/client/src/ui/CombatLog.tsx, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/PanelUnidad.tsx]
  related: [DEC-087, DEC-084]
---

# TC-924 — Sin etiquetas «A1», «B2» en el tablero; nombres en registro, iniciativa y ventana

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-08 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** Partida de práctica de TC-922 (`anim=0`).
- **Pasos:** Comprobar `__pdEtiquetas` → terminar una activación → desplegar el registro → leer registro, iniciativa y ventana → pasar el ratón por un nombre rival del registro.
- **Resultado esperado:** Ninguna unidad lleva etiqueta visible; ni el registro, ni las frases de la iniciativa, ni la ventana de la unidad contienen códigos `[AB]n`; el id va en `data-unidad`; pasar el ratón por el nombre señala esa unidad en el tablero (`data-hover`, anillo blanco).
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-924/01-registro-senala-en-tablero.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-924/02-tablero-sin-etiquetas.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-924-01-registro-senala-en-tablero.png`; `okf/arte/exp-arte/pt-TC-924-02-tablero-sin-etiquetas.png`.
