---
id: TC-982
type: test
title: "Crítico condicional: objetivo con un estado alterado perjudicial"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/critico.ts]
  related: [DEC-096]
---

# TC-982 — Crítico condicional: objetivo con un estado alterado perjudicial

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** soldado contra muñeco paralizado, envenenado o con una coraza (estado solo beneficioso); asesino con daga envenenadora y un soldado.
- **Pasos:** golpear a cada objetivo; con la daga, golpear dos veces seguidas con unidades distintas.
- **Resultado esperado:** paralizado o envenenado: crítico por `estado` (50 PV); con coraza: golpe normal (24 PV); el primer golpe de la daga no es crítico y el siguiente sobre ese objetivo sí.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-982/`.
