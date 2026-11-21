---
id: TC-589
type: test
title: "Comprar una plaza de despliegue y desplegar con ella"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-051, ESP-012]
  implemented_by: [packages/senda/test/v2-plazas.test.ts]
  related: [DEC-069]
---

# TC-589 — Comprar una plaza de despliegue y desplegar con ella

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-051]]
- **Datos de prueba:** Senda lineal con una cuarta unidad y provisiones de sobra; mercado y campamento.
- **Pasos:** comprarPlaza y comprar plaza en el mercado; comprarPlaza en el campamento; guardar y leer; marchar y desplegar.
- **Resultado esperado:** plazas sube en 1, se cobra ceil(preciosPlaza[i] × multPrecioPlaza), sale plazaComprada con su lugar, slotOffer trae en `precios` el número y el precio de todas las plazas que quedan, el artículo plaza se regenera con el precio siguiente sin marcarse vendido, legalActions ofrece comprarPlaza y no comprar plaza; el campamento sigue abierto; la plaza persiste y el despliegue admite pendiente.maximo = min(plazas, unidades).
- **Evidencia:** `tests/evidence/<fecha>/TC-589/` (compra-mercado.json)
