---
id: TC-673
type: test
title: "`frameColor` pinta el filete y «Ficha completa» llama a `onUnitInfo`"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, REQ-092, ESP-012]
  implemented_by: [apps/client/test/combate.test.ts]
  related: [DEC-077]
---

# TC-673 — `frameColor` pinta el filete y «Ficha completa» llama a `onUnitInfo`

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[HU-062]], [[REQ-092]] (carril U, ESP-012 §7.1, tarea U1-01 y U1-06)
- **Datos de prueba:** `BoardView` renderizado en el servidor con el tablero Phaser sustituido; panel de unidad y `abrirFicha` sobre el estado inicial del hot-seat con la semilla 7.
- **Pasos:** renderizar el marco con y sin `frameColor`; pulsar «Ficha completa» del panel; abrir la ficha con y sin `onUnitInfo`.
- **Resultado esperado:** con `frameColor` el marco lleva ese color en `--marco-filete`; sin él, el acento; «Ficha completa» entrega el id de la unidad; con `onUnitInfo` se llama a esa función con el id y no se abre la ficha propia; sin ella se abre la ficha propia.
- **Evidencia:** `tests/evidence/<fecha>/TC-673/`: ficheros JSON del caso.
