---
id: TC-992
type: test
title: "La previsión contiene al golpe real, con v1 y con v2 (propiedad)"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/preview.ts]
  related: [DEC-096]
---

# TC-992 — La previsión contiene al golpe real, con v1 y con v2 (propiedad)

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** 16 escenas al azar de 8 unidades con atributos, heridas y estados variados, con v1 y con v2.
- **Pasos:** prever cada acción sobre hasta dos objetivos y resolverla 40 veces con el motor.
- **Resultado esperado:** todo daño del golpe y del contraataque cae en [mín, máx] de la previsión; con v2 mínimo = máximo en todos los golpes y hay críticos previstos; con v1 no hay causas de crítico.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-992/`.
