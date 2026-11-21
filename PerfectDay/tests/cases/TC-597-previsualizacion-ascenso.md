---
id: TC-597
type: test
title: "Previsualización del ascenso"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-064, ESP-012]
  implemented_by: [packages/senda/test/v2-interfaz.test.ts]
  related: [DEC-079]
---

# TC-597 — Previsualización del ascenso

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-064]]
- **Datos de prueba:** Configuración de prueba con umbrales 1, 2, 3 y 4; sendas en fase de ascenso (enFase), semillas 1 a 3.
- **Pasos:** previewAscension con cada atributo ofrecido y comparación con asignarAscenso.
- **Resultado esperado:** despues es la unidad que deja asignarAscenso; attrsAntes y attrsDespues coinciden con unitAttrs; la senda no cambia.
- **Evidencia:** `tests/evidence/<fecha>/TC-597/` (previsualizacion.json)
