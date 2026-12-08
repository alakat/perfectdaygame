---
id: TC-945
type: test
title: "Previsión para una unidad sin la activación y desde una casilla hipotética"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [packages/rules-core/test/preview.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-945 — Previsión para una unidad sin la activación y desde una casilla hipotética

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** dos soldados y un lancero por bando con una rival (B2) que no tiene la activación; arquero A1 en (1,1) fuera de alcance del lancero B1 en (4,5), con un soldado aliado en (4,2).
- **Pasos:** pedir la previsión de B2 sin la activación y con ella; pedir la del arquero desde su casilla, con `from` (4,3) y con `from` (6,5); mover de verdad el arquero a (4,3) y resolver 300 veces con el motor.
- **Resultado esperado:** sin la activación la previsión es idéntica a la que da con ella, y `proximaUt` sale de su suceso en la pila; el desglose recoge el apoyo defensivo de la aliada del objetivo. Desde su casilla el motivo es FUERA_DE_ALCANCE; con `from` la previsión es idéntica a la de la unidad ya colocada allí, incluye el apoyo que la cubre en esa casilla (y no en la otra) y acota las 300 resoluciones reales.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
