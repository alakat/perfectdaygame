---
id: TC-668
type: test
title: "El panel de unidad enseña sus datos con iconos y ayuda; «Ficha completa»"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, REQ-090, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-668 — El panel de unidad enseña sus datos con iconos y ayuda; «Ficha completa»

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-062]], [[REQ-090]] (carril U, ESP-012 §7.1, tarea U1-06)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900; textos de `game/ayuda.ts`.
- **Pasos:** mirar el panel de la unidad activa; pasar por el icono de Fuerza; pulsar «Ficha completa»; pulsar el Soldado rival B1 en el tablero.
- **Resultado esperado:** el panel enseña retrato, PV y PM, los ocho atributos con su icono y valor, y armas con su coste en UT; el tooltip de Fuerza es el texto de la tabla única; «Ficha completa» (sin `onUnitInfo`) abre la ficha de esa unidad en un popup (U2-02, [[TC-767]]); al pulsar B1 el panel pasa a «Unidad señalada» con B1. La llamada a `onUnitInfo` la comprueba [[TC-673]].
- **Evidencia:** `tests/evidence/<fecha>/TC-668/`: capturas numeradas por paso (`NN-<paso>.png`).
