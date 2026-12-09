---
id: TC-1100
type: test
title: "Nueva senda como videojuego: inicio sobre la escena, diorama, lista de compañías y Empezar (1280×720 y 960×640)"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, nueva-senda, p-13]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola4-nueva-senda.spec.ts, apps/client/src/ui/senda/ElegirCompania.tsx, apps/client/src/ui/senda/Inicio.tsx, apps/client/src/ui/senda/Diorama.tsx]
  related: [DEC-110, DEC-094, DEC-091, DEC-087]
---

# TC-1100 — Nueva senda como videojuego: inicio sobre la escena, diorama, lista de compañías y Empezar (1280×720 y 960×640)

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** P-13 de `okf/plan/PENDIENTES-exp-cartucho.md`; mockup D «selección» aprobado por Miki.
- **Datos de prueba:** Semilla 433271 por URL; sin crónica (compañías iniciales).
- **Pasos:** Abrir `/?modo=senda&semilla=433271` → Senda nueva → comprobar La Guardia elegida → elegir Los Cazadores → Empezar.
- **Resultado esperado:** Inicio sobre `escena-portada`; en «Elige tu compañía» la primera disponible viene elegida (flecha y `data-seleccionada`), el diorama (`data-arte=assets`) lleva sus minis; al elegir otra cambian el diorama y las provisiones (las de `createRun`); la página no hace scroll y la barra con Empezar se ve entera a los dos tamaños; Empezar crea la senda con esa compañía, la semilla y muerte permanente.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1100/`; revisión: `okf/arte/exp-arte/o4-TC-1100-*.png` (inicio, La Guardia y Los Cazadores a 1280 y 960).
