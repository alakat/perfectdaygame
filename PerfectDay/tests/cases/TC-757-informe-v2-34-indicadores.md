---
id: TC-757
type: test
title: "Informe completo: los 34 indicadores con el objetivo de cada modo y los datos vigilados de R2"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-informe-r2.test.ts]
  related: [DEC-074, DEC-082]
---

# TC-757 — Informe completo: los 34 indicadores con el objetivo de cada modo y los datos vigilados de R2

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §8.1, BRIEF-S §5 (S2-04); DEC-082)
- **Datos de prueba:** Resúmenes construidos a mano: tres sendas de «cauto» con cuatro paradas de combate y sus métricas por asalto (unidades, costes, bajas, golpes, primera baja y una muerte por Sentencia en una derrota), dos de «ancho» (ganadas), dos de «alto» (una ganada) y dos de «nocturno» ganadas, una con el hito de Los Noctámbulos.
- **Pasos:** construir el informe de R2 en los dos modos y su Markdown.
- **Resultado esperado:** 34 filas numeradas en cada modo, todas medidas salvo la 33 («no medido en R2»); 10 = 3,75 / 6 / sin datos; 11 = 75 %; 12 = 1,41; 15 = 1,6; 16 = 60 %; 17 = 66,7 %; 27 = 50 puntos; 32 sin datos (sin duelos); 34 = 50 %; vigilados de Sentencia 25 %, 50 % y 100 %, reparto de plantillas y los de v1 presentes; sin NaN ni Infinity.
- **Evidencia:** `tests/evidence/<fecha>/TC-757/informe-permanente.md`, `informe-clasico.md` e `indicadores-r2.json`.
