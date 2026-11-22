---
id: TC-837
type: test
title: "El tablero ocupa el hueco disponible (más grande) y el mapa de la senda ocupa todo el ancho"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, REQ-092, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-837 — El tablero ocupa el hueco disponible (más grande) y el mapa de la senda ocupa todo el ancho

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]] (ajustes de Miki tras jugar La Senda v2, comentario 5 (cambio 5); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Entrar en una batalla de La Senda y medir el lienzo; volver al mapa de la senda y medir el grafo.
- **Resultado esperado:** El lienzo llena el alto que dejan línea de tiempo y botonera (o el ancho de su columna) y mide más de 760 px de ancho (antes unos 700); el grafo del mapa ocupa el ancho del cuerpo de la pantalla (más del 80 % de la ventana).
- **Evidencia:** `tests/evidence/<fecha>/TC-837/` (capturas numeradas por paso (`NN-<paso>.png`)).
