---
id: TC-937
type: test
title: "Marchar de noche: la confirmación sale junto a «Marchar» a 1366×768 y «Marchar igualmente» marcha"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, senda, p-10]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/ui/senda/Mapa.tsx, apps/client/src/ui/senda/ConfirmarMarchaNoche.tsx, apps/client/src/ui/senda/flotante.ts]
  related: [DEC-061, DEC-065, DEC-086]
---

# TC-937 — Marchar de noche: la confirmación sale junto a «Marchar» a 1366×768 y «Marchar igualmente» marcha

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1366×768)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-10 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** La misma senda nocturna que TC-936.
- **Pasos:** Elegir la parada, pulsar «Marchar», «Marchar igualmente».
- **Resultado esperado:** La confirmación cumple las mismas condiciones de posición; al confirmar, la senda sale del mapa y el reloj avanza.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-937/01-confirmacion-1366x768.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-937/02-marcha-confirmada.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-937-01-confirmacion-1366x768.png`; `okf/arte/exp-arte/ps-TC-937-02-marcha-confirmada.png`.
