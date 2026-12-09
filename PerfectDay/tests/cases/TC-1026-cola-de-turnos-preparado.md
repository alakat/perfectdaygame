---
id: TC-1026
type: test
title: "Un ataque preparado se lee como «Golpe preparado → objetivo» con su barra de carga"
status: vigente
tags: [test, nivel-e2e, ola31, pendientes, p-14]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-cola.spec.ts, tests/e2e/ola31.ts, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/cola-turnos.css, apps/client/src/game/timeline.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-048, DEC-086, DEC-098]
---

# TC-1026 — Un ataque preparado se lee como «Golpe preparado → objetivo» con su barra de carga

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-14 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** el Goliath con el hacha preparada contra el Acechador (B1), impacto 12 UT después.
- **Pasos:** abrir la batalla con el tablero quieto → comprobar la cola de turnos → captura.
- **Resultado esperado:** La fila del preparado dice «Golpe preparado →», lleva el sprite del objetivo y una barra con «impacta en N UT» (N = UT del impacto − ahora) y `data-objetivo` B1; se ve entera.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1026/` (01-preparado, con el tamaño de pantalla en el nombre). Copia: `okf/arte/exp-arte/o31-TC-1026-*.png`. El «antes» (regla de +0 a +30) se capturó con `PD_COLA_ANTES=1`: `o31-TC-1026-01-antes-*.png`.
