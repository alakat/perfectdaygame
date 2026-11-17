---
id: TC-328
type: test
title: "Servidor falso: errores que solo detecta el servidor, por campo"
status: vigente
tags: [test, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-017, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-328 — Servidor falso: errores que solo detecta el servidor, por campo

- **Tipo:** error
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-017]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-006]] con nombre «Arquero idiota» (filtro de textos del servidor falso).
- **Pasos:** `validateUnit` y `publishUnit`; repetir con `serverChecksOnValidate: false`.
- **Resultado esperado:** Validar devuelve `TEXTO_NO_PERMITIDO` en `unit.name`; publicar responde 422 con el mismo campo y no publica.
- **Evidencia:** `tests/evidence/<fecha>/TC-328/` (JSON/TXT generados por el test, cuando aplica).
