---
id: TC-446
type: test
title: "Botín y ascenso con elección entre 2 atributos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/loot.test.ts]
---

# TC-446 — Botín y ascenso con elección entre 2 atributos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** copia de senda.json con las tres entradas de botín de R1 siempre ofrecidas; galones de la unidad puestos a medida.
- **Pasos:** ganar una batalla, elegir vendas, provisiones y galón, y asignar los puntos de ascenso.
- **Resultado esperado:** misma oferta con la misma semilla; vendas y provisiones según la tabla; el galón que alcanza el umbral abre el ascenso con attrPoints(2) − attrPoints(1) puntos y 2 atributos distintos por punto.
- **Evidencia:** `tests/evidence/<fecha>/TC-446/oferta.json`, `tests/evidence/<fecha>/TC-446/ascenso.json`.
