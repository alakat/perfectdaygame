---
id: TC-1427
type: test
title: "Precio de mercado con Sello del barón y Arca de la capataz"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-148, DEC-149, ESP-015]
  implemented_by: [packages/senda/test/market.test.ts, apps/client/test/senda.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1427 — Precio de mercado con Sello del barón y Arca de la capataz

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-148]], [[DEC-149]] y [[ESP-015]] §9.
- **Datos de prueba:** Reliquias con precioMercado 0,9 y 0,85 en una senda de semilla fija; campamento (con muerte permanente, para tener recluta) con y sin el Sello; mercado con el Sello en venta a precio fijo 40. Dataset: [[DS-OLA7]].
- **Pasos:** Entrar en el mercado sin reliquias, con una y con las dos; comparar los precios de reclutas, curar, quitar, reliquia (con precio base fijo) y plaza de despliegue. Entrar en un campamento con y sin el Sello. Comprar el Sello en un mercado y mirar el resto de artículos. Texto del efecto en el cliente con factores 0,9, 0,85 y 1,2.
- **Resultado esperado:** Con las dos, todos los precios (también la reliquia y la plaza) son ceil(base x multPrecio x 0,765); con una, x 0,9; sin ellas, el precio base. En el campamento la plaza, el recluta y slotOffer no llevan el descuento. Tras comprar el Sello, los reclutas, curar, quitar y la plaza que quedan bajan a ceil(base x multPrecio x 0,9) y el Sello vendido conserva lo que costó. El cliente dice «en el mercado cobran un 10 % menos» / «15 % menos» / «20 % más» ([[DEC-149]]).
- **Evidencia:** `tests/evidence/<fecha>/TC-1427/` (precios-con-descuento.json, campamento-sin-descuento.json, sello-comprado-en-el-mercado.json, texto-precio-mercado.json).
