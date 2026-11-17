---
id: TC-334
type: test
title: "Biblioteca de sprites: selector en el editor y tablero con spriteId"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-334 — Biblioteca de sprites: selector en el editor y tablero con spriteId

- **Tipo:** camino feliz + error
- **Nivel:** E2E (Playwright, servidor falso)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-320]]: unidad de Carla con `sprite.soldier.3`.
- **Pasos:** Selector de sprite e icono por clase y cambio de clase; partida contra la IA con la unidad de Carla y un arquero original.
- **Resultado esperado:** 3 variantes por clase con la 1 por defecto y cambio al cambiar de clase; en el tablero A1 se dibuja con `sprite.soldier.3` y las originales con la inicial (sin spriteId).
- **Evidencia:** `tests/evidence/<fecha>/TC-334/` (capturas Playwright).
