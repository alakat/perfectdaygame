---
id: TC-325
type: test
title: "Biblioteca de sprites procedural: tres variantes por clase"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-325 — Biblioteca de sprites procedural: tres variantes por clase

- **Tipo:** camino feliz + error
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** Clases del catálogo original.
- **Pasos:** `spritesForClass`/`iconsForClass` por clase; `artById` y `artFor` con id existente y desconocido.
- **Resultado esperado:** 3 sprites (`sprite.<clase>.<n>`) y 3 iconos (`icon.<clase>.<n>`) distintos por clase; un id desconocido devuelve undefined y el tablero usa la ficha por defecto.
- **Evidencia:** `tests/evidence/<fecha>/TC-325/` (JSON/TXT generados por el test, cuando aplica).
