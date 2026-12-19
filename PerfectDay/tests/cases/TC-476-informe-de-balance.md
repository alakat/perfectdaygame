---
id: TC-476
type: test
title: "Informe de balance de La Senda"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-informe.test.ts]
  related: [DEC-038]
---

# TC-476 — Informe de balance de La Senda

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** resúmenes de senda fabricados para «cauto» y «aleatorio» con dos compañías, victorias, derrotas, descansos y batallas de cada luz; y tres sendas reales jugadas con runSenda.
- **Pasos:** resumir las sendas, construir el informe de la ronda 1 y su Markdown.
- **Resultado esperado:** el informe (v2, en tramos) trae los apartados 1 a 13 (sin duelo de luz) con los valores esperados; la tabla final lleva los 34 indicadores de ESP-010 §8.1 con el objetivo de muerte permanente, marca «cumple» y «no cumple», da «sin datos» cuando no hay base y «no medido en R1» en los que llegan después; las atascadas van entre los datos vigilados; en las sendas reales, las desplegadas de cada batalla salen de runSenda y las participantes son desplegadas.
- **Evidencia:** `tests/evidence/<fecha>/TC-476/informe.json`, `tests/evidence/<fecha>/TC-476/informe.md`.
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
