---
id: TC-327
type: test
title: "La ficha del editor es la misma ficha de la partida"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-327 — La ficha del editor es la misma ficha de la partida

- **Tipo:** camino feliz + error
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** [[DS-006]].
- **Pasos:** `sheetPreview` + `unitSheet` con el paquete válido y el inválido.
- **Resultado esperado:** Ficha viva con nombre, atributos base, arma nueva entre las acciones y PV = VIT × escala; el inválido no tiene ficha.
- **Evidencia:** `tests/evidence/<fecha>/TC-327/` (JSON/TXT generados por el test, cuando aplica).
