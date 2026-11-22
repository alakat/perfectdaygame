---
id: TC-840
type: test
title: "La ficha y el panel de unidad explican qué da el apoyo, a quién y cuándo, y no lo confunden con el daño del rival tipo"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-062, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-840 — La ficha y el panel de unidad explican qué da el apoyo, a quién y cuándo, y no lo confunden con el daño del rival tipo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-062]] (ajustes de Miki tras jugar La Senda v2, comentario 6 (cambio 6); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Abrir la ficha de una unidad de la compañía con apoyo; después, en combate, pasar por el apoyo del panel de unidad.
- **Resultado esperado:** La ficha enseña la explicación exacta de `explicarApoyo` (con «aliados» y sin «rango») y la línea del rival tipo va rotulada «Al defenderse»; el tooltip del apoyo del panel de unidad dice lo mismo.
- **Evidencia:** `tests/evidence/<fecha>/TC-840/` (capturas numeradas por paso (`NN-<paso>.png`)).
