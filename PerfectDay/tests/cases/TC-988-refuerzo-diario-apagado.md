---
id: TC-988
type: test
title: "Refuerzo diario apagado o con otros parámetros"
status: vigente
tags: [test, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/senda/test/reglas-v2.test.ts, packages/senda/src/refuerzo.ts, packages/content/src/senda.ts]
  related: [DEC-097, DEC-072]
---

# TC-988 — Refuerzo diario apagado o con otros parámetros

- **Tipo:** alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** v2 con la pieza P-03 apagada; reglas originales; `porDia` 0, forma compuesta, tope, solo jefes y sin destino.
- **Pasos:** preparar batallas de los días 1 y 3 y calcular factores.
- **Resultado esperado:** sin la pieza la configuración no trae la regla y los PV no cambian con el día; con v1 tampoco, aunque senda.json traiga los parámetros; cada parámetro hace lo que dice.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-988/`.
