---
id: TC-485
type: test
title: "Errores del campamento"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/days.test.ts]
---

# TC-485 — Errores del campamento

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** contexto lineal de prueba con el reloj de prueba de TC-484; campamento con y sin provisiones; llegada al campamento 5 tramos antes del alba para la acampada corta.
- **Pasos:** entrenar sin unidad y sin provisiones; segunda acción; acampar hasta el alba con menos de minimoTramos.
- **Resultado esperado:** FALTA_UNIDAD, PROVISIONES_INSUFICIENTES y FASE_INCORRECTA; la acampada corta vale como un alto y no quita aflicciones.
- **Evidencia:** `tests/evidence/<fecha>/TC-485/errores-campamento.json`.
