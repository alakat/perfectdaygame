---
id: TC-499
type: test
title: "Élites y jefes en los bordes"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/rivals.test.ts]
---

# TC-499 — Élites y jefes en los bordes

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** configuraciones de prueba sin élites y con presupuesto mínimo.
- **Pasos:** entrar en el jefe de acto y en el jefe final.
- **Resultado esperado:** sin élites el jefe de acto usa nombreBatalla y perfilBatalla; el núcleo del jefe final entra entero aunque supere el presupuesto.
- **Evidencia:** `tests/evidence/<fecha>/TC-499/nucleo-jefe-final.json`.
