---
id: TC-1419
type: test
title: "Reloj y rivales sin plazo ni vigilia"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [packages/senda/test/sin-plazo.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1419 — Reloj y rivales sin plazo ni vigilia

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda.json real; semillas 3 y 5; copia con `rivales.escaladoPorDia` a 0 para aislar el escalado por día. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real).
- **Pasos:** Avanzar el reloj 400 tramos con `advanceClock`; generar el rival de la primera batalla con el reloj 0 y con un reloj tardío (≥ 1000) al mismo momento del día.
- **Resultado esperado:** Los sucesos son solo `relojAvanzado`, `diaCerrado` y `provisionesCambiadas`; el rival tardío tiene los mismos asaltos y avisos que el del reloj 0 y no lleva `refuerzosPlazo`.
- **Evidencia:** `tests/evidence/<fecha>/TC-1419/` (sucesos-400-tramos.json, rival-reloj-0-y-tardio.json).
