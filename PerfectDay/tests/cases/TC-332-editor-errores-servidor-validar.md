---
id: TC-332
type: test
title: "Los errores que solo detecta el servidor se muestran junto a su campo"
status: vigente
tags: [test, error-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-017, REQ-022, ESP-006]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-332 — Los errores que solo detecta el servidor se muestran junto a su campo

- **Tipo:** error
- **Nivel:** E2E (Playwright, servidor falso)
- **Historia de usuario:** [[HU-017]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-320]]: nombre «Arquero idiota».
- **Pasos:** Escribir el nombre y esperar a la validación del servidor.
- **Resultado esperado:** Error `TEXTO_NO_PERMITIDO` junto al nombre y en el resumen; publicar deshabilitado.
- **Evidencia:** `tests/evidence/<fecha>/TC-332/` (capturas Playwright).
