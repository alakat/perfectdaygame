---
id: TC-987
type: test
title: "Refuerzo diario de los rivales: días 1, 2 y 3"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/senda/test/reglas-v2.test.ts, packages/senda/src/refuerzo.ts, packages/senda/src/battle.ts]
  related: [DEC-097, DEC-072]
---

# TC-987 — Refuerzo diario de los rivales: días 1, 2 y 3

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** senda real con v2 en fase de batalla, con el reloj de la batalla llevado a los días 1, 2 y 3.
- **Pasos:** leer `rivales.refuerzoDiario`, calcular el factor y preparar la batalla de cada día.
- **Resultado esperado:** factor 1, 1,1 y 1,2; los mismos rivales tienen un 10 % y un 20 % más de PV máximos y entran con ellos; la compañía no cambia.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-987/`.
