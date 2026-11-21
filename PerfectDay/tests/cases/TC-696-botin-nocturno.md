---
id: TC-696
type: test
title: "Botín nocturno"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-047, ESP-012]
  implemented_by: [packages/senda/test/v2-luz.test.ts]
  related: [DEC-071]
---

# TC-696 — Botín nocturno

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-047]]
- **Datos de prueba:** configuración de prueba con botinNoche 0,25 (y otra con 0); una senda en fase de batalla (semilla 3) con la luz de la batalla cambiada a día, crepúsculo y noche.
- **Pasos:** ganar la misma batalla con un resultado fabricado con cada luz.
- **Resultado esperado:** de noche, ceil(base × 1,25) provisiones de batalla; de día y en el crepúsculo, la base; con botinNoche 0, la base también de noche.
- **Evidencia:** `tests/evidence/<fecha>/TC-696/` (botin-nocturno.json)
