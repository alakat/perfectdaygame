---
id: TC-478
type: test
title: "«cauto» en el botín y en el despliegue"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-cauto.test.ts]
  related: [DEC-056]
---

# TC-478 — «cauto» en el botín y en el despliegue

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** La Guardia con semilla 1 tras ganar la primera batalla con un resultado fabricado; PV al 40 % y al 90 %, galones 0/0/1; La Guardia con semilla 2 ante la primera batalla con una o dos unidades malheridas.
- **Pasos:** pedir a «cauto» la acción en cada estado.
- **Resultado esperado:** vendas por debajo del 60 % de PV; galón para u3 (la que menos galones necesita para ascender) por encima; despliega u2 y u3 sin la malherida u1; con dos malheridas despliega las tres.
- **Evidencia:** `tests/evidence/<fecha>/TC-478/botin-vendas.json`, `tests/evidence/<fecha>/TC-478/botin-galon.json`, `tests/evidence/<fecha>/TC-478/despliegue.json`.
