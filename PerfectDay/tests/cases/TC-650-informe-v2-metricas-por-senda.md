---
id: TC-650
type: test
title: "Informe v2: métricas por senda"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-informe.test.ts]
  related: [DEC-074]
---

# TC-650 — Informe v2: métricas por senda

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §8.3, BRIEF-S §4, S1-03)
- **Datos de prueba:** un acto lineal con números de prueba (10 de experiencia por batalla, rango 2 a 20, 10 UT por tramo, plazas a 10/20/30); tres sendas construidas a mano con resultados fabricados (`fakeOutcome`): A (muerte permanente, victoria; u3 ociosa en la 1.ª y muerta en la 2.ª; plaza y recluta en el campamento), B (muerte permanente, derrota en la 2.ª) y C (modo clásico, victoria con una caída).
- **Pasos:** jugar las tres sendas con un guion fijo, resumirlas con `resumirSenda` y construir el informe.
- **Resultado esperado:** modo, paradas, acto, días, ascensos con su batalla (u1 y u2 en la 2.ª), plaza con su tramo y su precio, recluta, muerte con su parada (la 2), rango de las titulares, ingreso y gasto por concepto según la crónica y provisiones sobrantes; la derrota de B en la parada 2 sin ascensos; en C ascienden las tres; el grupo y los indicadores 7, 8, 9, 20, 21, 23, 26 y 28 salen de esas métricas.
- **Evidencia:** `tests/evidence/<fecha>/TC-650/` (metricas-por-senda.json, indicadores-por-senda.json).
