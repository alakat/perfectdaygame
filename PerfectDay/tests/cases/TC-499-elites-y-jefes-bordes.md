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
- **Datos de prueba:** configuraciones de prueba sin plantillas de jefe y con presupuesto mínimo.
- **Pasos:** entrar en el jefe de acto y en el jefe final.
- **Resultado esperado:** sin plantillas de jefe, el jefe de acto se sortea entre las demás plantillas sin lanzar y lleva su nombre y su perfil; el núcleo del jefe final entra entero aunque supere el presupuesto.
- **Evidencia:** `tests/evidence/<fecha>/TC-499/jefe-sin-plantillas.json`, `tests/evidence/<fecha>/TC-499/nucleo-jefe-final.json`.
