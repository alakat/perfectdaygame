---
id: TC-843
type: test
title: "El registro de combate va bajo el tablero, a todo el ancho, con iconos, categorías y nombres en el color de su bando"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, REQ-064, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-843 — El registro de combate va bajo el tablero, a todo el ancho, con iconos, categorías y nombres en el color de su bando

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-064]] (ajustes de Miki tras jugar La Senda v2, comentario 9 (cambio 9); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Abrir hot-seat, medir el registro; jugar hasta un golpe y leer sus últimas líneas.
- **Resultado esperado:** El registro empieza bajo el tablero y ocupa el ancho de la ventana; cada línea lleva icono SVG y categoría; los dos nombres de un golpe van en el color de su bando (azul propio, rojo rival) con contraste de 4,5:1 o más sobre el panel.
- **Evidencia:** `tests/evidence/<fecha>/TC-843/` (capturas numeradas por paso (`NN-<paso>.png`)).
