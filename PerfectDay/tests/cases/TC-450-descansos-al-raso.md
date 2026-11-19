---
id: TC-450
type: test
title: "Descansos de pago al raso: alto, acampar hasta el alba y hasta el ocaso"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, HU-048, ESP-009]
  implemented_by: [packages/senda/test/rest.test.ts]
---

# TC-450 — Descansos de pago al raso: alto, acampar hasta el alba y hasta el ocaso

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]] y [[HU-048]]
- **Datos de prueba:** copia de senda.json con un Agotamiento de prueba (INI −1); estados a medida con PV a 1, 50 provisiones y reloj a 10:00, 06:40 y 20:00; un estado en vigilia.
- **Pasos:** descansar con cada tipo y comparar con restOptions(); acampar en vigilia.
- **Resultado esperado:** cada descanso suma su tiempo, cobra y cura lo que anuncia restOptions; riesgo 0; acampar termina la vigilia y unitAttrs deja de aplicar el Agotamiento.
- **Evidencia:** `tests/evidence/<fecha>/TC-450/descansos.json`.
