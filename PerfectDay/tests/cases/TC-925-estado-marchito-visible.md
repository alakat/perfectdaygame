---
id: TC-925
type: test
title: "«Marchito» visible junto a la mini y en la ventana de la unidad, con popup"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, pendientes, p-09]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, tests/e2e/estados-fixtures.ts, apps/client/src/game/estados.ts, apps/client/src/ui/combate/EstadosUnidad.tsx, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/combate/PanelUnidad.tsx]
  related: [DEC-079, DEC-091]
---

# TC-925 — «Marchito» visible junto a la mini y en la ventana de la unidad, con popup

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-09 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** Batalla de La Senda retomada con un registro del núcleo (`batallaConEstados`): «Marchito» en A1, A2 y A3 y cinco estados en B1, aplicados en la UT 0 con los valores del catálogo.
- **Pasos:** Continuar la senda → comprobar el icono de la activa en el tablero → pasar el ratón → comprobar la ventana de la unidad y su popup.
- **Resultado esperado:** Icono PNG `state.senda_marchito` junto a la mini; popup con «Marchito», «Fuerza (FUE) −2», «Ataque (ATQ) −1» y «Quedan N UT (hasta la UT M)», dentro de la ventana; la ventana de la unidad enseña «Marchito N UT» con el mismo popup.
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-925/01-marchito-tablero.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-925/02-marchito-popup-tablero.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-925/03-marchito-ventana-popup.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-925-01-marchito-tablero.png`; `okf/arte/exp-arte/pt-TC-925-02-marchito-popup-tablero.png`; `okf/arte/exp-arte/pt-TC-925-03-marchito-ventana-popup.png`.
