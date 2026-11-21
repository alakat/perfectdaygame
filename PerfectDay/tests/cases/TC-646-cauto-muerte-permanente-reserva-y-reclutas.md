---
id: TC-646
type: test
title: "«cauto» con muerte permanente: reserva y reclutas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, HU-053, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-politicas.test.ts]
  related: [DEC-080]
---

# TC-646 — «cauto» con muerte permanente: reserva y reclutas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]], [[HU-053]] (carril S, ESP-010 §4.8 y §5.6, BRIEF-S §3)
- **Datos de prueba:** La Guardia (semilla 3) con u1 al 40 % de PV y un asesino sano en la reserva, en los dos modos, ante una batalla de día con 3 plazas; La Guardia con muerte permanente y solo dos unidades (una muerta) y 200 provisiones, en un campamento, en un mercado y en el mapa con una batalla y un campamento elegibles.
- **Pasos:** pedir a «cauto» la acción en cada estado; en el campamento, aplicar la compra y volver a pedir.
- **Resultado esperado:** con muerte permanente despliega u2, u3 y el asesino (u1 se queda en la reserva); en el modo clásico, las tres diurnas; sin reserva más sana, u1 ocupa su plaza; con menos unidades vivas que plazas compra el recluta del campamento y después sigue, en el mercado compra la recluta más cara que puede pagar y en el mapa elige el campamento; con las plazas llenas no desvía la ruta.
- **Evidencia:** `tests/evidence/<fecha>/TC-646/cauto-muerte-permanente.json`.
