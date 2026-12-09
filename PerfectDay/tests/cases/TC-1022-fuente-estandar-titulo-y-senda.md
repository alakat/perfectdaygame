---
id: TC-1022
type: test
title: "Fuente estándar en la pantalla de título y en el mapa de La Senda; el logotipo, en pixelada"
status: vigente
tags: [test, happy-path, nivel-e2e, ola31, pendientes, p-16]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-fuente.spec.ts, apps/client/src/ui/tokens.css, apps/client/src/ui/cartucho/cartucho.css, apps/client/src/ui/cartucho/cartucho-pantallas-c.css, apps/client/src/ui/App.tsx]
  depends_on: [tests/e2e/senda-fixtures.ts]
  related: [DEC-086]
---

# TC-1022 — Fuente estándar en el título y en el mapa de La Senda

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-16 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** pantalla de título sin senda guardada; senda nueva (`nueva()`) inyectada para el mapa.
- **Pasos:** abrir el título → medir; continuar la senda → medir el mapa.
- **Resultado esperado:** todo el texto visible usa Atkinson Hyperlegible salvo el logotipo en texto (Pixelify Sans); ningún texto por debajo de 12 px; ningún botón ni título desborda su caja; la página no se desplaza en horizontal.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1022/01-titulo-<pantalla>.png`, `02-senda-mapa-<pantalla>.png`. Copia: `okf/arte/exp-arte/o31-TC-1022-*.png`.
