---
id: TC-418
type: test
title: "Tutorial: la casilla resaltada sigue al paso y no aparece fuera del tutorial"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-418 — Tutorial: la casilla resaltada sigue al paso y no aparece fuera del tutorial

- **Tipo:** happy path (con alternativo: fuera del tutorial no hay marco)
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 1 por URL y una práctica normal.
- **Pasos:** en la lección 1, comprobar el marco; mover a [6,2]; comprobar el marco; abrir una práctica.
- **Resultado esperado:** el marco señala [6,2] en el paso 1 y la posición del Goliath ([7,2]) en el paso 2; en la práctica `data-guia-celdas` es `[]`.
- **Evidencia:** `tests/evidence/<fecha>/TC-418/` (capturas).
