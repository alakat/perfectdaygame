---
id: TC-936
type: test
title: "Marchar de noche: la confirmación sale junto a «Marchar» a 1280×720; Escape espera y devuelve el foco"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, senda, p-10]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-senda.spec.ts, apps/client/src/ui/senda/Mapa.tsx, apps/client/src/ui/senda/ConfirmarMarchaNoche.tsx, apps/client/src/ui/senda/flotante.ts]
  related: [DEC-061, DEC-065, DEC-084, DEC-086]
---

# TC-936 — Marchar de noche: la confirmación sale junto a «Marchar» a 1280×720; Escape espera y devuelve el foco

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-10 de la prueba del Cartucho isométrico (`okf/plan/PENDIENTES-exp-cartucho.md`).
- **Datos de prueba:** Senda en el mapa al empezar la noche del día 1 con la primera parada elegible como batalla (`deNoche`, `conPrimeraParada`): la marcha tiene riesgo de mal encuentro.
- **Pasos:** Elegir la parada, pulsar «Marchar», Escape.
- **Resultado esperado:** `alertdialog` con el riesgo, `position: fixed`, entero dentro de la ventana, sin tapar «Marchar» y a 16 px o menos de él; el foco en «Esperar»; Escape la cierra, el foco vuelve a «Marchar» y el reloj no cambia.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-936/01-confirmacion-1280x720.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-936/02-escape-espera.png`. Copia para revisión: `okf/arte/exp-arte/ps-TC-936-01-confirmacion-1280x720.png`; `okf/arte/exp-arte/ps-TC-936-02-escape-espera.png`.
