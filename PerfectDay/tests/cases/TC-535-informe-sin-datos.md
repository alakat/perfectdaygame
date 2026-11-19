---
id: TC-535
type: test
title: "Informe sin sendas ganadas ni duelo de luz"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-informe.test.ts]
---

# TC-535 — Informe sin sendas ganadas ni duelo de luz

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** solo derrotas de «cauto», sin duelos.
- **Pasos:** construir el informe de R2.
- **Resultado esperado:** ningún indicador divide por cero; los que no tienen datos valen null y marcan «no cumple»; el Markdown no contiene NaN ni Infinity.
- **Evidencia:** `tests/evidence/<fecha>/TC-535/informe-sin-datos.md`.
