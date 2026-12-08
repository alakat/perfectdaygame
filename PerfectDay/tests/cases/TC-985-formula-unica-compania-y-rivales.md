---
id: TC-985
type: test
title: "Una sola fórmula para la compañía y los rivales de La Senda"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/senda/test/reglas-v2.test.ts, packages/content/src/reglas.ts, packages/senda/src/catalog.ts]
  related: [DEC-096]
---

# TC-985 — Una sola fórmula para la compañía y los rivales de La Senda

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** catálogo y senda.json reales con el conjunto v2; tres parejas de unidad propia y rival con los mismos atributos y la misma arma.
- **Pasos:** recorrer las funciones de impacto y daño del catálogo de La Senda; prever el golpe en los dos sentidos; crear las tres compañías iniciales.
- **Resultado esperado:** todas las armas y hechizos comparten impacto base, mínimo y daño mínimo y no tienen tirada; el golpe vale lo mismo en los dos sentidos; la compañía no tiene VIT mínima propia y sus PV son VIT × escala de PV; con v1 los rivales conservan su impacto base 0,4 y su mínimo 0,5.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-985/`.
