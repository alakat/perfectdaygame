---
id: TC-1308
type: test
title: "El botón de zoom acerca hacia la unidad activa (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola5-combate.test.ts, apps/client/src/ui/combate/camara.ts, apps/client/src/ui/BoardView.tsx]
  related: [DEC-121]
---

# TC-1308 — El botón de zoom acerca hacia la unidad activa (unitario)

- **Tipo:** camino feliz y alternativo.
- **Motivo:** en la integración de las olas 5 a 7, el botón «+» acercaba hacia el centro de la zona útil. A 1600×900, con las unidades arriba a la izquierda, dos pulsaciones las mandaban bajo la cabecera, en contra de DEC-121.
- **Datos:** zona útil de 800×500. Cámara `{s:1, x:-100, y:20}` con la activa en (150, 60) del mundo; cámara `{s:2}` con la activa en (900, 10) y sin activa.
- **Esperado:**
  - Con la activa a la vista, el ancla es su posición en la zona útil, (50, 80).
  - Sin activa, o con la activa fuera de la zona útil, el ancla es el centro, (400, 250).
- **Evidencia:** `tests/evidence/<fecha>/TC-1308/ancla.json`.
- **Regresión E2E:** exp-arte-tablero, exp-cartucho, exp-cartucho-menu y exp-cartucho-pendientes-tablero (42 de 42 en verde).
