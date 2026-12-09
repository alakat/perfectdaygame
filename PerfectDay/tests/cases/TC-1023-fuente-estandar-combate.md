---
id: TC-1023
type: test
title: "Combate con la fuente estándar: cifras tabulares, mínimo de 12 px y sin desbordes"
status: vigente
tags: [test, happy-path, nivel-e2e, ola31, pendientes, p-16]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-fuente.spec.ts, apps/client/src/ui/tokens.css, apps/client/src/ui/cartucho/cartucho.css, apps/client/src/board/Board.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-086, DEC-092]
---

# TC-1023 — Combate con la fuente estándar

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-16 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** batalla de La Senda (`escenario()`), y práctica clásica `?modo=practica&semilla=7`.
- **Pasos:** abrir cada combate con el tablero quieto → medir fuentes, tamaños y desbordes → medir «111» y «000» con la fuente de la interfaz.
- **Resultado esperado:** todo en Atkinson Hyperlegible, nada por debajo de 12 px (solo la cifra decorativa del atajo, 11 px), sin botones ni títulos desbordados ni desplazamiento horizontal; `font-variant-numeric: tabular-nums` y «111» mide lo mismo que «000».
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1023/01-combate-<pantalla>.png`, `02-practica-<pantalla>.png`. Copia: `okf/arte/exp-arte/o31-TC-1023-*.png`.
