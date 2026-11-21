---
id: TC-778
type: test
title: "Supervivencia de la compañía no válida"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, REQ-082, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-supervivencia.test.ts]
  related: [DEC-083]
---

# TC-778 — Supervivencia de la compañía no válida

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-053]], [[REQ-082]]
- **Datos de prueba:** copias de senda.json con `vitMin` 0, 11 y 1,5, `vitFactor` 0 y −1, y sin el bloque `supervivencia`.
- **Pasos:** `parseSendaConfig` de cada copia; `companyVit` con valores extremos.
- **Resultado esperado:** todas las copias se rechazan; la VIT de partida nunca pasa de 10 ni baja de `vitMin`.
- **Evidencia:** `tests/evidence/<fecha>/TC-778/` (rechazos.json)
