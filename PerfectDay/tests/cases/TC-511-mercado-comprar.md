---
id: TC-511
type: test
title: "Mercado: comprar descuenta provisiones y el artículo queda vendido"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-511 — Mercado: comprar descuenta provisiones y el artículo queda vendido

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** compañía herida ante un mercado, con tantas provisiones como la suma de los precios en venta. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** comprar una reliquia, un recluta y curar a una unidad; salir del mercado.
- **Resultado esperado:** cada compra descuenta su precio; reliquia y recluta quedan vendidos (la reliquia aparece en la cabecera y el recluta en la compañía); curar pide unidad, la deja con sus PV máximos y sigue a la venta; salir lleva al mapa.
- **Evidencia:** `tests/evidence/<fecha>/TC-511/`: `01-mercado.png`, `02-reliquia-y-recluta-vendidos.png`, `03-unidad-curada.png`, `04-fuera-del-mercado.png`.
