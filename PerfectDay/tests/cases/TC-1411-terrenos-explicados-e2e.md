---
id: TC-1411
type: test
title: "Qué hace cada terreno, en la casilla y en la leyenda (E2E)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola6-hallazgos.spec.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/combate/LeyendaTablero.tsx]
  related: [DEC-014, DEC-077]
---

# TC-1411 — Qué hace cada terreno, en la casilla y en la leyenda (E2E)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** batalla `escenario()`; una casilla de árbol vacía y a la vista.
- **Pasos:** señalar el árbol; abrir la leyenda del tablero.
- **Resultado esperado:** el bocadillo dice «Árbol», «Transitable: entrar cuesta 1 punto de movimiento» y «No tapa ni protege»; la leyenda lista los terrenos del mapa con su coste (árbol transitable, cuesta 1; roca, 3).
- **Evidencia:** `tests/evidence/<fecha>/OLA6/TC-1411/`; copia `okf/arte/exp-arte/o6-TC-1411-*.png`.
