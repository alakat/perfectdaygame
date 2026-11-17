---
id: TC-331
type: test
title: "Calculadora de daño esperado en el editor"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-331 — Calculadora de daño esperado en el editor

- **Tipo:** camino feliz + error
- **Nivel:** E2E (Playwright, servidor falso)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-320]]: Maza cruz 1–1 contra mago y goliat.
- **Pasos:** Cambiar la unidad de referencia, subir la fuerza y vaciar el campo de fuerza.
- **Resultado esperado:** Más daño esperado contra el mago que contra el goliat; sube con la fuerza; con el campo vacío se marca el error y la calculadora lo avisa sin romperse.
- **Evidencia:** `tests/evidence/<fecha>/TC-331/` (capturas Playwright).
