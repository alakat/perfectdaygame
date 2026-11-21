---
id: TC-783
type: test
title: "Escape cierra el popup de arriba y no el de debajo; el foco vuelve a donde estaba"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-senda-accesibilidad.spec.ts]
  related: [DEC-078, DEC-079]
---

# TC-783 — Escape cierra el popup de arriba y no el de debajo; el foco vuelve a donde estaba

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Requisito:** [[REQ-099]]
- **Datos de prueba:** `nueva()` en el mapa.
- **Pasos:** Abrir la ficha de la primera unidad desde la tira de la compañía; pulsar Tabulador 40 veces; con el foco en el aspa de la ficha, pulsar H; pulsar Escape dos veces.
- **Resultado esperado:** El foco no sale de la ficha; la leyenda se abre encima (es el elemento visible en su centro); el primer Escape cierra solo la leyenda y el foco vuelve a la ficha; el segundo cierra la ficha y el foco vuelve a la tarjeta que la abrió.
- **Evidencia:** `tests/evidence/<fecha>/TC-783/`: `NN-leyenda-sobre-la-ficha.png`, `NN-queda-la-ficha.png`, `NN-sin-popups.png`.
