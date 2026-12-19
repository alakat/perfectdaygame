---
id: TC-1427
type: test
title: "Precio de mercado con Sello del barón y Arca de la capataz"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-148, ESP-015]
  implemented_by: [packages/senda/test/market.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1427 — Precio de mercado con Sello del barón y Arca de la capataz

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-148]] y [[ESP-015]] §9.
- **Datos de prueba:** Reliquias con precioMercado 0,9 y 0,85 en una senda de semilla fija. Dataset: [[DS-OLA7]].
- **Pasos:** Entrar en el mercado sin reliquias, con una y con las dos; comparar los precios de reclutas, curar, quitar, reliquia (con precio base fijo) y plaza de despliegue.
- **Resultado esperado:** Con las dos, todos los precios (también la reliquia y la plaza) son ceil(base x multPrecio x 0,765); con una, x 0,9; sin ellas, el precio base.
- **Evidencia:** `tests/evidence/<fecha>/TC-1427/` (precios-con-descuento.json).
