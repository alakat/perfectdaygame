---
id: TC-984
type: test
title: "Un solo crítico: su ausencia, sin acumulación, sin roce y condiciones apagables"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/test/reglas-v2.test.ts, packages/rules-core/src/critico.ts]
  related: [DEC-096]
---

# TC-984 — Un solo crítico: su ausencia, sin acumulación, sin roce y condiciones apagables

- **Tipo:** camino feliz, alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** muñeco contra muñeco sin condiciones (100 semillas); objetivo envenenado y atacante apoyado a la vez; conjunto con la condición de apoyo apagada.
- **Pasos:** resolver los golpes y consultar `critCauses`.
- **Resultado esperado:** sin condición el golpe es normal con cualquier semilla (30 PV, multiplicador 1, nunca roce); con dos condiciones el multiplicador es el mismo 1,5 y `critBy` lista las dos; con la condición apagada no cuenta; con las reglas originales no hay causas.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-984/`.
