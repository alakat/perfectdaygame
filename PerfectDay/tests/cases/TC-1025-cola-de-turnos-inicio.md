---
id: TC-1025
type: test
title: "Al empezar: una fila por turno numerada, con sprite, nombre, «en N UT» y vida; la activa destacada; aliado y rival por color"
status: vigente
tags: [test, nivel-e2e, ola31, pendientes, p-14]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-cola.spec.ts, tests/e2e/ola31.ts, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/cola-turnos.css, apps/client/src/game/timeline.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-048, DEC-086, DEC-098]
---

# TC-1025 — Al empezar: una fila por turno numerada, con sprite, nombre, «en N UT» y vida; la activa destacada; aliado y rival por color

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-14 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** batalla de La Senda recién empezada (`escenario()`).
- **Pasos:** abrir la batalla con el tablero quieto → comprobar la cola de turnos → captura.
- **Resultado esperado:** Cada fila de activación tiene 40 px o más y dice «en N UT» según su UT; la activa es la 1, dice «AHORA», mide 48 px o más y su sprite 36 px o más; aliado y rival tienen distinto color de borde; la cola cabe en la pantalla, a la derecha del escenario, y señalar una fila señala su unidad en el tablero.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1025/` (01-inicio, 02-inicio-senalada, con el tamaño de pantalla en el nombre). Copia: `okf/arte/exp-arte/o31-TC-1025-*.png`. El «antes» (regla de +0 a +30) se capturó con `PD_COLA_ANTES=1`: `o31-TC-1025-01-antes-*.png`.
