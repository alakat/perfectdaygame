---
id: TC-1402
type: test
title: "Esperar, Terminar y «¡A por ellos!» previstos por el núcleo (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [packages/rules-core/test/ola6-acciones.test.ts, packages/rules-core/src/decide.ts]
  related: [DEC-079]
---

# TC-1402 — Esperar, Terminar y «¡A por ellos!» previstos por el núcleo (unitario)

- **Tipo:** camino feliz y error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** duelo de soldados del catálogo de prueba; tiradas fijadas con `withRolls`.
- **Pasos:** `activationEndUt` y `chargeOdds` sin actuar, tras mover y tras un intento; aplicar Wait, EndActivation y Charge.
- **Resultado esperado:** sin actuar, Esperar y Terminar acaban con el coste de esperar; tras mover, Terminar no suma y Esperar suma; la probabilidad del intento es la del motor (0,45 y 0,2025) y la carga fallida acaba con `utSiFalla`; sin intentos o sin ser la activa, null.
- **Evidencia:** salida de Vitest (`tests/results/unit.json`).
