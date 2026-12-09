---
id: TC-1027
type: test
title: "La intención del rival se lee en su fila con el mismo texto que su pastilla del tablero"
status: vigente
tags: [test, nivel-e2e, ola31, pendientes, p-14]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-cola.spec.ts, tests/e2e/ola31.ts, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/cola-turnos.css, apps/client/src/game/timeline.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-048, DEC-086, DEC-098]
---

# TC-1027 — La intención del rival se lee en su fila con el mismo texto que su pastilla del tablero

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-14 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** la escena de TC-1014: el Asesino aislado con el Acechador y el Hostigador a su alcance, que actúan en las UT 2 y 3.
- **Pasos:** abrir la batalla con el tablero quieto → comprobar la cola de turnos → captura.
- **Resultado esperado:** Cada fila de rival con intención lleva «→ Objetivo −N» idéntico al texto de su pastilla sobre el tablero (daño recortado a la vida restante), con calavera si lo derriba, y se ve entera.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1027/` (01-intencion, con el tamaño de pantalla en el nombre). Copia: `okf/arte/exp-arte/o31-TC-1027-*.png`. El «antes» (regla de +0 a +30) se capturó con `PD_COLA_ANTES=1`: `o31-TC-1027-01-antes-*.png`.
