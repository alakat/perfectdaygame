---
id: TC-832
type: test
title: "La botonera (acciones y coste en UT) está encima del tablero en práctica, hot-seat, tutorial, puzle y La Senda"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, REQ-092, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-832 — La botonera (acciones y coste en UT) está encima del tablero en práctica, hot-seat, tutorial, puzle y La Senda

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]] (ajustes de Miki tras jugar La Senda v2, comentario 2 (cambio 2); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Abrir cada modo y medir la botonera y el marco del tablero.
- **Resultado esperado:** En los cinco modos la botonera (panel de acciones y barra de coste en UT) acaba por encima del marco del tablero y en su misma columna.
- **Evidencia:** `tests/evidence/<fecha>/TC-832/` (capturas numeradas por paso (`NN-<paso>.png`)).
