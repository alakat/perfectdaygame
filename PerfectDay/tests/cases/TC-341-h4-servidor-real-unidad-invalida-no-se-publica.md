---
id: TC-341
type: test
title: "H4 contra el servidor real: una unidad inválida no se publica y muestra los errores del servidor por campo"
status: vigente
tags: [test, error-path, nivel-e2e, hito-H4, f4, servidor-real]
relations:
  traces_to: [HU-016, HU-018, REQ-022, REQ-023, REQ-024, ESP-006]
  depends_on: [DS-340]
  implemented_by: [tests/e2e/f4-online.spec.ts]
  related: [DEC-038, DEC-040, TC-132]
---

# TC-341 — H4 contra el servidor real: unidad inválida rechazada con motivos por campo

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, servidor real con proveedor OAuth falso)
- **Historias de usuario:** [[HU-016]], [[HU-018]]
- **Requisitos:** [[REQ-022]], [[REQ-023]], [[REQ-024]]
- **Hito:** H4 — Creación de unidades (integración de F4)
- **Datos de prueba:** [[DS-340]] (ATQ 8 con límite de balance 6; coste base 1).
- **Pasos:** Elena abre el editor, crea un arquero nuevo, pone ATQ 8 y coste base 1 y espera la respuesta de `POST /api/units/validate`.
- **Resultado esperado:** el servidor responde `ok: false` con `LIMITE_BALANCE` en `unit.baseAttrs.ATQ` y `COSTE_INSUFICIENTE` en `unit.baseCost`; el editor pinta cada motivo junto a su campo, marca el coste insuficiente y deshabilita «Publicar»; `GET /api/units/mine` no cambia.
- **Evidencia:** `tests/evidence/<fecha>/TC-341/` (captura del editor con los errores; `validate.json` con la petición y la respuesta).
- **Estado:** implementado (integración F4, 2026-11-17).
