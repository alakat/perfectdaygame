---
id: TC-674
type: test
title: "«Ficha completa» de una unidad caída no abre nada ni llama a `onUnitInfo`"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, ESP-012]
  implemented_by: [apps/client/test/combate.test.ts]
  related: [DEC-077]
---

# TC-674 — «Ficha completa» de una unidad caída no abre nada ni llama a `onUnitInfo`

- **Tipo:** camino alternativo (error)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[HU-062]] (carril U, ESP-012 §7.1, tarea U1-06)
- **Datos de prueba:** estado inicial del hot-seat con la semilla 7 con una unidad marcada como caída.
- **Pasos:** renderizar el panel de esa unidad y pulsar «Ficha completa»; abrir su ficha con y sin `onUnitInfo`.
- **Resultado esperado:** el panel dice que ha caído y el botón está desactivado; pulsarlo no hace nada; `abrirFicha` no llama a `onUnitInfo` ni abre la ficha propia.
- **Evidencia:** `tests/evidence/<fecha>/TC-674/`: ficheros JSON del caso.
