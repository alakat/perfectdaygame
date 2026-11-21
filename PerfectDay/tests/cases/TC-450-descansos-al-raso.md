---
id: TC-450
type: test
title: "Descansos de pago al raso: alto, acampar hasta el alba y hasta el ocaso"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, HU-048, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/rest.test.ts]
---

# TC-450 — Descansos de pago al raso: alto, acampar hasta el alba y hasta el ocaso

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]] y [[HU-048]]
- **Datos de prueba:** copia de senda.json con un Agotamiento de prueba (INI −1) y un reloj de prueba (10 tramos por franja, alto de 3 tramos, acampada mínima de 10, vigilia de 40); precios y curas de senda.json; estados a medida con PV a 1, 50 provisiones y reloj en los tramos 15 (día), 30 (noche), 12, 5 y 20; un estado en vigilia (41 tramos despierta) en el tramo 70.
- **Pasos:** descansar con cada tipo y comparar con restOptions(); acampar en vigilia.
- **Resultado esperado:** el alto suma 3 tramos; acampar lleva al primer tramo de la franja de destino posterior (alba en el tramo 40, ocaso en el 20 o en el 60); cada descanso cobra y cura lo que anuncia restOptions (coste en provisiones y en tramos); riesgo 0; acampar termina la vigilia, awakeStretches vuelve a 0 y unitAttrs deja de aplicar el Agotamiento.
- **Evidencia:** `tests/evidence/<fecha>/TC-450/descansos.json`.
