---
id: TC-478
type: test
title: "«cauto» en el botín y en el despliegue"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-cauto.test.ts]
  related: [DEC-056]
---

# TC-478 — «cauto» en el botín y en el despliegue

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** La Guardia con semilla 1 tras ganar la primera batalla con un resultado fabricado; PV al 40 % y al 90 %, experiencia 0/0/1; La Guardia con semilla 2, una cuarta unidad y 3 plazas, ante la primera batalla con una o dos unidades malheridas.
- **Pasos:** pedir a «cauto» la acción en cada estado.
- **Resultado esperado:** vendas por debajo del 60 % de PV; experiencia para u3 (la que menos necesita para ascender) por encima; con una malherida despliega las tres sanas (u2, u3 y u4) y deja a la malherida en la reserva; con dos malheridas la más sana de ellas ocupa la plaza que quedaría vacía (v2: despliegue por plazas, ESP-010 §5.6).
- **Evidencia:** `tests/evidence/<fecha>/TC-478/botin-vendas.json`, `tests/evidence/<fecha>/TC-478/botin-experiencia.json`, `tests/evidence/<fecha>/TC-478/despliegue.json`.
