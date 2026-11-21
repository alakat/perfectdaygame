---
id: TC-604
type: test
title: "Previsualización del ascenso no válida"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-064, ESP-012]
  implemented_by: [packages/senda/test/v2-interfaz.test.ts]
  related: [DEC-079]
---

# TC-604 — Previsualización del ascenso no válida

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-064]]
- **Datos de prueba:** Senda en el mapa y senda en fase de ascenso (semilla 6).
- **Pasos:** previewAscension fuera de fase, con otra unidad y con un atributo no ofrecido.
- **Resultado esperado:** FASE_INCORRECTA y ATRIBUTO_NO_OFRECIDO (dos veces).
- **Evidencia:** `tests/evidence/<fecha>/TC-604/` (previsualizacion-no-valida.json)
