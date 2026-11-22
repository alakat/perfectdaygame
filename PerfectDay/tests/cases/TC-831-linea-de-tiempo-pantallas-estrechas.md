---
id: TC-831
type: test
title: "[alternativo] A 1000 y a 700 px la línea de tiempo sigue a todo el ancho, sin desplazamiento horizontal ni solapes"
status: vigente
tags: [test, error-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-060, REQ-091, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-831 — [alternativo] A 1000 y a 700 px la línea de tiempo sigue a todo el ancho, sin desplazamiento horizontal ni solapes

- **Tipo:** camino de error o alternativo
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (ajustes de Miki tras jugar La Senda v2, comentario 1 (cambio 1); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Abrir hot-seat a 1000 y a 700 px de ancho y medir línea de tiempo, botonera, tablero y paneles.
- **Resultado esperado:** La línea de tiempo sigue a todo el ancho; no hay desplazamiento horizontal; línea de tiempo, botonera y tablero no se solapan; los paneles laterales pasan bajo el tablero.
- **Evidencia:** `tests/evidence/<fecha>/TC-831/` (capturas numeradas por paso (`NN-<paso>.png`)).
