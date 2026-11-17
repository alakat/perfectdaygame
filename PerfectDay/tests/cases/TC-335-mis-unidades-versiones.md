---
id: TC-335
type: test
title: "Mis unidades: versión nueva, historial y duplicado propio"
status: vigente
tags: [test, happy-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-017, REQ-022, ESP-006]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-335 — Mis unidades: versión nueva, historial y duplicado propio

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, servidor falso)
- **Historia de usuario:** [[HU-017]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-320]]: Hoplita con arma Sarisa.
- **Pasos:** Publicar, editar (versión nueva con DEF 3), ver versiones y duplicar la propia.
- **Resultado esperado:** Versión 1 y luego 2; historial con 2 versiones; al editar y al duplicar, la Sarisa vuelve como borrador; el duplicado se publica como unidad nueva.
- **Evidencia:** `tests/evidence/<fecha>/TC-335/` (capturas Playwright).
