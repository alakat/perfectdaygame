---
id: TC-312
type: test
title: "El duelo asimétrico agrega tasas de victoria y sirve para calibrar el point-buy"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-018, HU-030, REQ-024]
  related: [DEC-038]
---

# TC-312 — El duelo asimétrico agrega tasas de victoria y sirve para calibrar el point-buy

- **Tipo:** camino feliz y camino de error
- **Nivel:** unitario (Vitest: packages/ai/test/duel.test.ts (+ `pnpm --filter @perfectday/sim calibrate`))
- **Trazabilidad:** [[HU-018]], [[HU-030]], [[REQ-024]] · [[DEC-038]] · [[ESP-006]]
- **Datos de prueba:** 3 soldados contra 1 en el mapa original 10×10, semillas 1..5; ejércitos monotipo de presupuesto 60 en la calibración.
- **Pasos:** `duel()` dos veces con las mismas semillas; `duel()` con 200 unidades; script de calibración.
- **Resultado esperado (camino feliz):** 10 partidas (cada semilla en los dos bandos), tasas de victoria ≥ 0,8 para el ejército de 3 y resultado idéntico al repetir; la calibración escribe `tests/results/pointbuy-calibration.json`.
- **Resultado esperado (camino de error):** Un ejército que no cabe en la zona de despliegue lanza un error claro («zona A con N casillas…»).
- **Evidencia:** `tests/evidence/<fecha>/TC-312/` (`duelo-3-contra-1.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
