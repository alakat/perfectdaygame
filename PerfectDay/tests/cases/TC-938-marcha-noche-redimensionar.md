---
id: TC-938
type: test
title: "Marchar de noche: al cambiar el tamaño de la ventana la confirmación sigue dentro, y al cerrar la parada desaparece"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, senda, p-10]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/ui/senda/Mapa.tsx, apps/client/src/ui/senda/ConfirmarMarchaNoche.tsx, apps/client/src/ui/senda/flotante.ts]
  related: [DEC-065, DEC-086]
---

# TC-938 — Marchar de noche: al cambiar el tamaño de la ventana la confirmación sigue dentro, y al cerrar la parada desaparece

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1366×768 → 1280×720 → 1024×600 → 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-10 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** La misma senda nocturna que TC-936.
- **Pasos:** Abrir la confirmación, cambiar el tamaño de la ventana tres veces y cerrar la ventana de la parada.
- **Resultado esperado:** Tras cada cambio la confirmación se recoloca junto a «Marchar» y dentro de la ventana (también a 1024×600); al cerrar la parada desaparece y el reloj no cambia.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-938/01-confirmacion-1024x600.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-938/02-cerrar-la-parada-quita-la-confirmacion.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-938-01-confirmacion-1024x600.png`; `okf/arte/exp-arte/ps-TC-938-02-cerrar-la-parada-quita-la-confirmacion.png`.
