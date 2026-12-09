---
id: TC-1021
type: test
title: "Estado aplicado por la IA rival (Trabado) visible junto a la mini, en la cabecera del menú, en la ventana y en la ficha"
status: vigente
tags: [test, happy-path, nivel-e2e, ola31, pendientes, p-17]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-estados.spec.ts, apps/client/src/ui/ActionPanel.tsx, apps/client/src/ui/combate/EstadosUnidad.tsx, apps/client/src/ui/combate/PanelUnidad.tsx, apps/client/src/ui/senda/Compania.tsx]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [TC-1020, DEC-079, DEC-098]
---

# TC-1021 — Estado aplicado por la IA rival, visible en todas partes

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-17 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** batalla de La Senda con el Hostigador (B2) activo en la UT 1 junto al Goliath, que actúa en la UT 2. Sin estados al empezar. Precondición comprobada con el núcleo: la IA del perfil del rival elige el Látigo, que aplica «Trabado» (`chooseIntent` + `step`).
- **Pasos:** Continuar → la IA juega → al volver el turno (Goliath activo) comprobar tablero, cabecera del menú, ventana de la unidad, popup y «Ficha completa».
- **Resultado esperado:** icono «Trabado» junto al Goliath, en la cabecera del menú y en la ventana («Trabado N UT»), todo a la vista sin desplazar; popup con «Movimiento (MOV) −2» y la duración; la ficha de la compañía lista «Trabado» con su efecto.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1021/01-trabado-tablero-cabecera-ventana-<pantalla>.png`, `02-trabado-popup-<pantalla>.png`, `03-trabado-ficha-<pantalla>.png`. Copia: `okf/arte/exp-arte/o31-TC-1021-*.png`.
- **Camino alternativo cubierto:** el estado lo aplica la IA (no el jugador) y afecta a una unidad propia.
