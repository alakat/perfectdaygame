---
id: TC-136
type: test
title: "Declarar un coste base inferior al mínimo se rechaza"
status: vigente
tags: [test, hu, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-018, REQ-024]
  depends_on: [DS-006, DS-007]
---

# TC-136 — Declarar un coste base inferior al mínimo se rechaza

- **Tipo:** camino de error
- **Nivel:** unitario + calibración (Vitest: packages/content/src/pointBuy.test.ts; `pnpm --filter @perfectday/sim calibrate`)
- **Historia de usuario:** [[HU-018]] — Calcular el coste en puntos con point-buy
- **Requisitos:** [[REQ-024]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Las 8 unidades originales; `unit-bundle-coste-insuficiente.json` (coste base 10 con mínimo 25).
- **Pasos:** Calcular el mínimo de las originales; validar el paquete con coste insuficiente; ejecutar el script de calibración (duelos asimétricos).
- **Resultado esperado:** Las 8 originales a ±15 % de su coste (−13,3 % … +13,3 %); el paquete se rechaza con COSTE_INSUFICIENTE en `unit.baseCost` y el mínimo en el mensaje; `tests/results/pointbuy-calibration.json` con la tabla y las tasas de victoria.
- **Evidencia:** `tests/evidence/<fecha>/TC-136/` (`originales-point-buy.json`, `coste-insuficiente.json`) y `tests/results/pointbuy-calibration.json`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
