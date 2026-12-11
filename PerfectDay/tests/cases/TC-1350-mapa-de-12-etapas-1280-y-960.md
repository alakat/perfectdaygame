---
id: TC-1350
type: test
title: "Mapa de 12 etapas a 1280×720 y 960×640: legible y desplazable"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123]
  implemented_by: [apps/client/src/ui/senda/Mapa.tsx, apps/client/src/ui/senda/cartucho-senda-b.css]
  depends_on: [DS-OLA7]
---

# TC-1350 — Mapa de 12 etapas a 1280×720 y 960×640: legible y desplazable

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, tests/e2e/ola7-senda-larga.spec.ts)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]].
- **Datos de prueba:** Senda nueva (semilla 20261119, «guardia»). Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Abrir el mapa a cada tamaño; comprobar las 13 columnas, las elegibles a la vista, el tamaño de los iconos y el desplazamiento; desplazar hasta el jefe.
- **Resultado esperado:** El mapa se desplaza dentro de su escenario (nunca la página), los iconos miden 28 px o más y el jefe se ve al final. Capturas `o7-mapa-12-etapas-*`.
- **Evidencia:** `tests/evidence/<fecha>/TC-1350/`.
