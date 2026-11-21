---
id: TC-652
type: test
title: "Informe v2: forma en los dos modos y determinismo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-informe.test.ts]
  related: [DEC-074]
---

# TC-652 — Informe v2: forma en los dos modos y determinismo

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §8.1, BRIEF-S §4, S1-03)
- **Datos de prueba:** las sendas de TC-650 (A y B con muerte permanente, C en el modo clásico); dos sendas reales de «cauto» con La Guardia (semillas 1 y 2) en cada modo, jugadas dos veces.
- **Pasos:** construir el informe de cada modo y su Markdown; repetir la construcción desde runSenda y comparar.
- **Resultado esperado:** en los dos modos la tabla final tiene 34 filas numeradas del 1 al 34 (las mismas que `INDICADORES`), mide en R1 justo los indicadores 1 a 9, 13, 14, 18 a 26 y 28 a 31 y marca los demás «no medido en R1»; el Markdown nombra el modo, su tabla tiene 34 filas y trae los datos vigilados, sin NaN, Infinity ni undefined; dos ejecuciones dan el mismo stableHash y el mismo Markdown.
- **Evidencia:** `tests/evidence/<fecha>/TC-652/` (informe-permanente.md, informe-clasico.md, determinismo.json).
