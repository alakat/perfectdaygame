---
id: TC-323
type: test
title: "Previsualización de alcance y área en la rejilla 9×9"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-323 — Previsualización de alcance y área en la rejilla 9×9

- **Tipo:** camino feliz + error
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** Formas de prueba (manhattan 2–4, cruz 1–2 + área cuadrada 0–1, cuadrado 1–6).
- **Pasos:** `shapeGrid` con y sin objetivo, objetivo fuera de alcance y forma mayor que la rejilla.
- **Resultado esperado:** Manhattan 2–4 = 36 casillas; área cuadrada de radio 1 sobre un objetivo al alcance = 9; objetivo fuera de alcance = sin área; radio 6 marcado como recortado. Evidencia ASCII de la rejilla.
- **Evidencia:** `tests/evidence/<fecha>/TC-323/` (JSON/TXT generados por el test, cuando aplica).
