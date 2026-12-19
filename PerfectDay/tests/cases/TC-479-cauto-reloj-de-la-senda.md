---
id: TC-479
type: test
title: "«cauto» con el reloj de la senda"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-cauto.test.ts]
  related: [DEC-059]
---

# TC-479 — «cauto» con el reloj de la senda

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** La Guardia y El Círculo en el mapa con el reloj (en tramos) al empezar el día, a mediodía o al empezar la noche del día 1 o a mediodía del día 3 sin haber acampado, con PV al 100 %, 60 % o 40 % y con o sin provisiones; las tres compañías iniciales para lucesDe.
- **Pasos:** pedir a «cauto» la acción en cada estado y calcular lucesDe.
- **Resultado esperado:** por debajo del 50 % hace el descanso largo (acamparAlba La Guardia, acamparOcaso El Círculo) y con la vida llena marcha aunque lleve días sin acampar; de noche La Guardia acampa y El Círculo marcha; sin provisiones no hace un alto; lucesDe da dia/noche (6), noche/dia (4) y crepusculo/dia (3).
- **Evidencia:** `tests/evidence/<fecha>/TC-479/decisiones.json`, `tests/evidence/<fecha>/TC-479/luces.json`.
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
