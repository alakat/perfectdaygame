---
id: TC-645
type: test
title: "«cauto» compra una plaza según su regla y despliega llenando las plazas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, HU-051, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-politicas.test.ts]
  related: [DEC-069]
---

# TC-645 — «cauto» compra una plaza según su regla y despliega llenando las plazas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]], [[HU-051]] (carril S, ESP-010 §5.6, BRIEF-S §3)
- **Datos de prueba:** La Guardia (semilla 3) con 3, 4 o 5 unidades (copias de u3; u5 es un asesino, nocturno); mercado y campamento generados por el núcleo; provisiones calculadas con `slotOffer`, `costeAcampada` y el precio de la recluta más barata (sin fijar números de `senda.json`); batalla de día o de noche con 4 plazas.
- **Pasos:** pedir a «cauto» la acción y aplicarla hasta que sale del mercado o del campamento; en el despliegue, pedir la acción.
- **Resultado esperado:** con una unidad en la reserva compra la plaza si le quedan provisiones para dos acampadas, y sale sin comprar con una provisión menos; sin reserva compra la plaza y después una recluta que la ocupe si puede pagar las dos y las dos acampadas; en el campamento aplica la misma regla; despliega 4 unidades con 4 plazas, primero por valor de luz de la batalla y después por PV, y deja en la reserva a la malherida si hay sanas para todas las plazas.
- **Evidencia:** `tests/evidence/<fecha>/TC-645/cauto-plazas.json`.
