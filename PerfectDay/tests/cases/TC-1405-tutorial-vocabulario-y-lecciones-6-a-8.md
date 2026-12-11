---
id: TC-1405
type: test
title: "Tutorial con el vocabulario nuevo y las lecciones 6 a 8 (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola6-hallazgos.test.ts, apps/client/src/game/tutorial.ts]
  related: [DEC-052, DEC-098, DEC-100, DEC-102]
---

# TC-1405 — Tutorial con el vocabulario nuevo y las lecciones 6 a 8 (unitario)

- **Tipo:** camino feliz y error
- **Nivel:** unitario (Vitest, motor real)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** lecciones 6 (Soldado en (3,2) y Goliath en (6,2)), 7 (Asesino junto al Goliath) y 8 (Soldado lejos del Goliath) con su semilla.
- **Pasos:** jugar cada lección sobre `LocalConnection` con la IA manual; mover a una casilla en peligro y esperar en lugar de terminar.
- **Resultado esperado:** ocho lecciones sin «pila», «fila fantasma», «línea de tiempo» ni «bando A»; las casillas de la lección 6 están fuera del peligro según `threatsAt`; cada lección se completa con su condición; moverse al peligro o esperar no hace avanzar.
- **Evidencia:** `tests/evidence/<fecha>/TC-1405/leccion-6.json`.
