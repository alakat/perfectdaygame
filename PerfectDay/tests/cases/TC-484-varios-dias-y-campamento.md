---
id: TC-484
type: test
title: "Varios días, día perfecto y campamento"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/days.test.ts]
---

# TC-484 — Varios días, día perfecto y campamento

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** contexto lineal de prueba (un acto, una parada por etapa, campamento en la última etapa) con un reloj de prueba (10 tramos por franja: día de 40 tramos; 10 UT por tramo; acampada mínima de 10); estados a medida con el reloj en el último tramo antes del alba, días en curso con bajas hasta maxBajas y por encima, y unidades con aflicciones.
- **Pasos:** cruzar el alba con un alto; ganar una batalla que empieza antes del alba; seguir varios días con altos; acampar, entrenar y seguir en un campamento.
- **Resultado esperado:** el día con diaPerfecto.batallas batallas y como mucho diaPerfecto.maxBajas bajas da diaPerfecto.provisiones al cruzar el alba y el que no lo es no; la batalla que llega en el tramo 39 y termina en el 45 cuenta para el día en que empezó; cada alba se cierra; en el campamento los descansos cuestan factorCoste, sin riesgo, acampar quita aflicciones y el descanso al raso siguiente sigue disponible; entrenar cobra, avanza entrenar.tramos y da entrenar.experiencia (con los ascensos resueltos vuelve al mapa).
- **Evidencia:** `tests/evidence/<fecha>/TC-484/dia-perfecto.json`, `tests/evidence/<fecha>/TC-484/batalla-de-madrugada.json`, `tests/evidence/<fecha>/TC-484/campamento-acampar.json`.
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
