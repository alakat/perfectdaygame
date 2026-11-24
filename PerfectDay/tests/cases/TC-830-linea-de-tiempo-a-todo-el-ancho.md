---
id: TC-830
type: test
title: "La línea de tiempo ocupa todo el ancho de la ventana, es más baja y conserva UT relativas y el corchete de misma UT"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-060, REQ-091, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-830 — La línea de tiempo ocupa todo el ancho de la ventana, es más baja y conserva UT relativas y el corchete de misma UT

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (ajustes de Miki tras jugar La Senda v2, comentario 1 (cambio 1); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Abrir hot-seat y medir la línea de tiempo; comprobar cifras, grupo de misma UT y su corchete; repetir en una batalla de La Senda.
- **Resultado esperado:** La línea de tiempo mide el ancho de la ventana (menos 16 px por lado), es más ancha que el tablero y no pasa de 96 px de alto (antes 124); rotula +0 a +30; las fichas de la misma UT van lado a lado dentro de un corchete sin relleno. Lo mismo en La Senda.
- **Evidencia:** `tests/evidence/<fecha>/TC-830/` (capturas numeradas por paso (`NN-<paso>.png`)).
