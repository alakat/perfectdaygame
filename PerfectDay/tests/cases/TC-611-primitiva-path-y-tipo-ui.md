---
id: TC-611
type: test
title: "Primitiva path y tipo ui en la biblioteca de arte"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-090, ESP-012]
  implemented_by: [apps/client/test/arte.test.ts]
  related: [DEC-076]
---

# TC-611 — Primitiva path y tipo ui en la biblioteca de arte

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-090]] (carril A, ESP-012 §7.1, tarea A1-02)
- **Datos de prueba:** trazados escritos en el test (una cuadrática y una cúbica, H y V, varios subtrazados, comandos no admitidos `A`, `l`, `S`, `T` y `X`) y todas las entradas de la biblioteca.
- **Pasos:** aproximar los trazados con `flattenPath`; pintar `ui.attr.def` con `ArtSvg` con y sin `color` y `title`; pintar un sprite de clase; recorrer todas las entradas de la biblioteca.
- **Resultado esperado:** las curvas se parten en 8 segmentos y pasan por sus puntos en t = 0,5; el SVG lleva el mismo `d`, un solo color (`currentColor` o el pedido), la capa al 22 % y `aria-hidden` sin título; el sprite de clase conserva sus colores y su nombre; ningún trazado de la biblioteca usa un comando no admitido y todos los puntos de los iconos caben en [-1, 1].
- **Evidencia:** `tests/evidence/<fecha>/TC-611/`: `trazado-aproximado.json`, `svg.html`, `recorrido.json`.
