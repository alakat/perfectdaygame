---
id: TC-342
type: test
title: "H4 contra el servidor real: paquetes manipulados en la API dan 422 con motivos y un no autor recibe 403"
status: vigente
tags: [test, error-path, nivel-e2e, hito-H4, f4, servidor-real, seguridad]
relations:
  traces_to: [HU-017, REQ-023, REQ-024, ESP-006]
  depends_on: [DS-340, DS-006]
  implemented_by: [tests/e2e/f4-online.spec.ts]
  related: [DEC-037, DEC-038, TC-133, TC-134, TC-305]
---

# TC-342 — H4 contra el servidor real: API manipulada (422) y versión de un no autor (403)

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright `page.request` con la cookie de sesión, servidor real con proveedor OAuth falso)
- **Historia de usuario:** [[HU-017]]
- **Requisitos:** [[REQ-023]], [[REQ-024]]
- **Hito:** H4 — Creación de unidades (integración de F4)
- **Datos de prueba:** [[DS-340]] y los paquetes de [[DS-006]].
- **Pasos:** con la sesión de Elena, `POST /api/units` con un paquete de coste insuficiente y con otro fuera de balance, saltándose el editor; después publica uno válido. Gael (otra cuenta) envía `PUT /api/units/<id>` sobre la unidad de Elena.
- **Resultado esperado:** 422 `UNIDAD_INVALIDA` con `COSTE_INSUFICIENTE` en `unit.baseCost` y `LIMITE_BALANCE` en `unit.baseAttrs.ATQ`; nada de eso aparece en las unidades de Elena; la válida da 201; el `PUT` de Gael da 403 `NO_ES_AUTOR` y la unidad sigue con una sola versión de «Elena».
- **Evidencia:** `tests/evidence/<fecha>/TC-342/` (captura de las respuestas 422/403, captura de Mis unidades con la válida en versión 1; `http.json` con cada petición y respuesta).
- **Estado:** implementado (integración F4, 2026-11-17).
