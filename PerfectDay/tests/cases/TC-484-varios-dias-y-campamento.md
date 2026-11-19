---
id: TC-484
type: test
title: "Varios días, día perfecto y campamento"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009]
  implemented_by: [packages/senda/test/days.test.ts]
---

# TC-484 — Varios días, día perfecto y campamento

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** contexto lineal de prueba (un acto, una parada por etapa, campamento en la última etapa); estados a medida con el reloj junto al alba, días en curso con y sin caídas y unidades con aflicciones.
- **Pasos:** cruzar el alba con un alto; ganar una batalla que empieza antes del alba; seguir en vigilia varios días; acampar, entrenar y seguir en un campamento.
- **Resultado esperado:** el día perfecto da diaPerfecto.provisiones al cruzar el alba y el que no lo es no; la batalla de madrugada cuenta para el día en que empezó; la vigilia sigue y cada alba se cierra; en el campamento los descansos cuestan factorCoste, sin riesgo, acampar quita aflicciones y el descanso al raso siguiente sigue disponible; entrenar cobra, avanza y da galones.
- **Evidencia:** `tests/evidence/<fecha>/TC-484/dia-perfecto.json`, `tests/evidence/<fecha>/TC-484/batalla-de-madrugada.json`, `tests/evidence/<fecha>/TC-484/campamento-acampar.json`.
