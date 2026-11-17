---
id: TC-330
type: test
title: "Arma nueva: primitivas y rejilla 9×9 en el editor"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-330 — Arma nueva: primitivas y rejilla 9×9 en el editor

- **Tipo:** camino feliz + error
- **Nivel:** E2E (Playwright, servidor falso)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-320]]: Mortero manhattan 2–4 con área cuadrada 0–1.
- **Pasos:** Crear unidad, arma nueva, activar área, elegir objetivo dentro y fuera de alcance, cambiar a cruz.
- **Resultado esperado:** 36 casillas de alcance, 9 de área sobre (0,−3); fuera de alcance, área 0 con aviso; en cruz, 12.
- **Evidencia:** `tests/evidence/<fecha>/TC-330/` (capturas Playwright).
