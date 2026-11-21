---
id: TC-758
type: test
title: "Informe con un grupo sin sendas ganadas: «sin datos», no 0"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-informe-r2.test.ts]
  related: [DEC-074]
---

# TC-758 — Informe con un grupo sin sendas ganadas: «sin datos», no 0

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §8.1, BRIEF-S §5 (S2-04))
- **Datos de prueba:** Los resúmenes de TC-757 con todas las sendas convertidas en derrotas en la parada 3.
- **Pasos:** construir el informe de R2 y su Markdown.
- **Resultado esperado:** los indicadores «por senda ganada» (8, 9, 20, 23, 24, 26, 28, 30 y 34) salen «sin datos» y no cumplen; los de todas las sendas tienen valor (1 = 0 %, 27 = 0 puntos, 7 = parada 3); sin NaN ni Infinity.
- **Evidencia:** `tests/evidence/<fecha>/TC-758/sin-ganadas.json`.
