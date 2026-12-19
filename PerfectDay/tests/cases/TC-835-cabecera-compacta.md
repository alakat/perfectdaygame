---
id: TC-835
type: test
title: "La cabecera de la senda es una línea fina con iconos; el texto completo va en tooltips"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-065, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084, DEC-137]
---

# TC-835 — La cabecera de la senda es una línea fina con iconos; el texto completo va en tooltips

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-065]] (ajustes de Miki tras jugar La Senda v2, comentario 4 (cambio 4); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Inyectar una senda nueva y medir la cabecera; leer el tooltip de cada dato y de cada unidad; abrir la ficha desde la cabecera.
- **Resultado esperado:** La cabecera mide como mucho 56 px de alto (antes unos 200); plazo, vela, provisiones, plazas y cada unidad llevan su texto completo en el tooltip; el botón de ficha de la cabecera abre la ficha.
- **Evidencia:** `tests/evidence/<fecha>/TC-835/` (capturas numeradas por paso (`NN-<paso>.png`)).
- **Cambio (DEC-137):** la cabecera compacta ya no lleva plazo ni vela; el popup de prueba es el de las provisiones.
