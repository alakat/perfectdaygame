---
id: TC-476
type: test
title: "Informe de balance de La Senda"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-informe.test.ts]
  related: [DEC-038]
---

# TC-476 — Informe de balance de La Senda

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** resúmenes de senda fabricados para «cauto» y «aleatorio» con dos compañías, victorias, derrotas, descansos, vigilia y batallas de cada luz; y tres sendas reales jugadas con runSenda.
- **Pasos:** resumir las sendas, construir el informe de la ronda 1 y su Markdown.
- **Resultado esperado:** el informe trae los apartados 1 a 6, 8, 10 (sin duelo de luz) y 11 con los valores esperados; la tabla final lleva los cinco indicadores de R1 y marca «cumple» y «no cumple» según sus objetivos.
- **Evidencia:** `tests/evidence/<fecha>/TC-476/informe.json`, `tests/evidence/<fecha>/TC-476/informe.md`.
