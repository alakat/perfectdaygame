---
id: TC-504
type: test
title: "Puntuación completa, senda perfecta y sendas completas"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/runs.test.ts]
---

# TC-504 — Puntuación completa, senda perfecta y sendas completas

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real; estados a medida para la puntuación y la senda perfecta; semillas 1 a 60 con las compañías alternadas, con playBattle y ganando con resultados fabricados.
- **Pasos:** puntuar; comprobar sendaPerfecta con cada condición que falla; repetir una senda; jugar 60 sendas con acciones legales al azar de dos formas.
- **Resultado esperado:** runScore suma los días perfectos y resta las maldiciones; el total va multiplicado por `modos.muertePermanente.multPuntuacion` con muerte permanente y por 1 en el modo clásico; sendaPerfecta verdadera solo cuando se cumplen todas las condiciones; el determinismo se mantiene; ninguna excepción, toda acción legal se acepta, el reloj no retrocede y las sendas ganadas recorren los tres actos pasando por todas las fases.
- **Evidencia:** `tests/evidence/<fecha>/TC-504/puntuacion.json`, `tests/evidence/<fecha>/TC-504/senda-perfecta.json`, `tests/evidence/<fecha>/TC-504/sendas.json`, `tests/evidence/<fecha>/TC-504/sendas-ganadas.json`.
