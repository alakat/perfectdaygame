---
id: TC-981
type: test
title: "Crítico condicional: el impacto de un ataque preparado"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/critico.ts]
  related: [DEC-096]
---

# TC-981 — Crítico condicional: el impacto de un ataque preparado

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** goliat de prueba con hacha preparada contra un muñeco de prueba, conjunto v2 fijo.
- **Pasos:** preparar el ataque y avanzar la partida hasta el impacto.
- **Resultado esperado:** el golpe diferido es crítico, `critBy` es `["preparado"]`, multiplica por 1,5 y hace 105 PV.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-981/`.
