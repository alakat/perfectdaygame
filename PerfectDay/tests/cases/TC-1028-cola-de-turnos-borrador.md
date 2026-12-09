---
id: TC-1028
type: test
title: "Al señalar una acción aparece «Tu acción te pondrá aquí» en su puesto"
status: vigente
tags: [test, nivel-e2e, ola31, pendientes, p-14]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-cola.spec.ts, tests/e2e/ola31.ts, apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/cola-turnos.css, apps/client/src/game/timeline.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [DEC-048, DEC-086, DEC-098]
---

# TC-1028 — Al señalar una acción aparece «Tu acción te pondrá aquí» en su puesto

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-14 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** batalla de La Senda recién empezada; se señala «Esperar».
- **Pasos:** abrir la batalla con el tablero quieto → comprobar la cola de turnos → captura.
- **Resultado esperado:** Aparece una fila con borde discontinuo «Tu acción te pondrá aquí», «en N UT» y «puesto P de D», entre la última fila con UT menor o igual y la primera con UT mayor; se ve sin desplazar (la lista se desplaza sola si hace falta); al soltar la acción desaparece.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1028/` (01-borrador, con el tamaño de pantalla en el nombre). Copia: `okf/arte/exp-arte/o31-TC-1028-*.png`. El «antes» (regla de +0 a +30) se capturó con `PD_COLA_ANTES=1`: `o31-TC-1028-01-antes-*.png`.
