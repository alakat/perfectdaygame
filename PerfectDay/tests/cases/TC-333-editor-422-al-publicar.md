---
id: TC-333
type: test
title: "Un 422 al publicar marca el campo rechazado y no publica"
status: vigente
tags: [test, error-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-017, REQ-022, ESP-006]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-333 — Un 422 al publicar marca el campo rechazado y no publica

- **Tipo:** error
- **Nivel:** E2E (Playwright, servidor falso `validacion=esquema`)
- **Historia de usuario:** [[HU-017]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-320]]: nombre «Lancero tonto», validador sin comprobaciones de servidor.
- **Pasos:** Publicar con la validación aparentemente correcta.
- **Resultado esperado:** Aviso «Rechazada por el servidor … UNIDAD_INVALIDA», error junto al nombre, estado «rechazada» y la lista de mis unidades sigue vacía.
- **Evidencia:** `tests/evidence/<fecha>/TC-333/` (capturas Playwright).
