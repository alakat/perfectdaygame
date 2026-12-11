---
id: TC-1352
type: test
title: "Fin del acto: desde la etapa 12 el jefe es elegible y se ve"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123]
  implemented_by: [apps/client/src/ui/senda/Mapa.tsx]
  depends_on: [DS-OLA7]
---

# TC-1352 — Fin del acto: desde la etapa 12 el jefe es elegible y se ve

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]].
- **Datos de prueba:** Senda situada en la etapa 12 del acto 1. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Abrir el mapa a 1280×720 y seleccionar al jefe.
- **Resultado esperado:** El jefe es elegible, está a la vista y su ventana se ve. Captura `o7-fin-de-acto-1280x720`.
- **Evidencia:** `tests/evidence/<fecha>/TC-1352/`.
