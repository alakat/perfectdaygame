---
id: TC-1351
type: test
title: "El mapa abre en la parada actual en mitad del acto"
status: vigente
tags: [test, happy-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123]
  implemented_by: [apps/client/src/ui/senda/Mapa.tsx]
  depends_on: [DS-OLA7]
---

# TC-1351 — El mapa abre en la parada actual en mitad del acto

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]].
- **Datos de prueba:** Senda situada en la etapa 7 del acto 1 (primer camino). Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Abrir el mapa a 960×640 y seleccionar la siguiente parada.
- **Resultado esperado:** La parada actual y la ventana de la elegida quedan a la vista, sin desplazar la página. Captura `o7-mapa-mitad-del-acto-960x640`.
- **Evidencia:** `tests/evidence/<fecha>/TC-1351/`.
