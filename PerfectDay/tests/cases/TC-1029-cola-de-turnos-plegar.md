---
id: TC-1029
type: test
title: "[alternativo] La cola se pliega a una tira de sprites y se recuerda"
status: vigente
tags: [test, nivel-e2e, ola31, pendientes, p-14]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-cola.spec.ts, tests/e2e/ola31.ts, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/cola-turnos.css, apps/client/src/game/timeline.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-048, DEC-086, DEC-098]
---

# TC-1029 — [alternativo] La cola se pliega a una tira de sprites y se recuerda

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-14 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** batalla de La Senda recién empezada.
- **Pasos:** abrir la batalla con el tablero quieto → comprobar la cola de turnos → captura.
- **Resultado esperado:** Al plegar, la cola mide menos de la mitad de ancho y la activa sigue a la vista; al recargar sigue plegada; al desplegar vuelve.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1029/` (01-plegada, con el tamaño de pantalla en el nombre). Copia: `okf/arte/exp-arte/o31-TC-1029-*.png`. El «antes» (regla de +0 a +30) se capturó con `PD_COLA_ANTES=1`: `o31-TC-1029-01-antes-*.png`.
