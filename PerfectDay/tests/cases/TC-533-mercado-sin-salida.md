---
id: TC-533
type: test
title: "Política que nunca sale del mercado"
status: vigente
tags: [test, error-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-senda.test.ts]
---

# TC-533 — Política que nunca sale del mercado

- **Tipo:** camino de error
- **Nivel:** integración (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** configuración de prueba con el mercado gratis (40 reclutas, compañía sin tope) y muchos mercados; límite de 30 acciones (`maxAcciones`).
- **Pasos:** jugar con una política que en el mercado siempre compra y nunca sale.
- **Resultado esperado:** runSenda corta con `LIMITE_DE_ACCIONES` sin lanzar, en fase mercado, con 30 acciones y ninguna `salirDelMercado`.
- **Evidencia:** `tests/evidence/<fecha>/TC-533/mercado-sin-salida.json`.
