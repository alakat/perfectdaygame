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
- **Datos de prueba:** copia de senda.json con las entradas de botín Experiencia (fijada en 1 punto), Vendas y Provisiones siempre ofrecidas y sin experiencia por la batalla; experiencia de la unidad puesta a medida (umbral de rango 2 menos 1).
- **Pasos:** ganar una batalla, elegir vendas, provisiones y Experiencia, y asignar los puntos de ascenso.
- **Resultado esperado:** misma oferta con la misma semilla; vendas y provisiones según la tabla; el punto de experiencia que alcanza `experiencia.umbrales` abre el ascenso con attrPoints(2) − attrPoints(1) puntos y 2 atributos distintos por punto.
- **Evidencia:** `tests/evidence/<fecha>/TC-446/oferta.json`, `tests/evidence/<fecha>/TC-446/ascenso.json`.
