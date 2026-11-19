---
id: TC-534
type: test
title: "Informe completo de la senda completa"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009]
  implemented_by: [packages/senda/test/bots-informe.test.ts]
---

# TC-534 — Informe completo de la senda completa

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** crónica de prueba con elecciones de botín, compras, encuentros, malos encuentros, pactos y campamento; resúmenes fabricados.
- **Pasos:** resumir la senda y construir el informe de R2.
- **Resultado esperado:** el apartado 9 cuenta las elecciones de la crónica; el Markdown trae los apartados 1 a 11 y el duelo de luz; la tabla final lleva los 13 indicadores de ESP-008 §14 que mide el simulador y las atascadas.
- **Evidencia:** `tests/evidence/<fecha>/TC-534/informe-r2.md`, `tests/evidence/<fecha>/TC-534/tabla-final.json`.
