---
id: TC-454
type: test
title: "Puntuación con tramos de margen, serialización y abandono"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/save.test.ts]
---

# TC-454 — Puntuación con tramos de margen, serialización y abandono

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real (contexto lineal de un acto, modo de muerte permanente por defecto); estados ganados a medida con el reloj antes, en y después del plazo; una senda con descanso, batalla pendiente y luz.
- **Pasos:** puntuar; serializar y leer; abandonar.
- **Resultado esperado:** los tramos de margen (plazo − reloj) solo cuentan en una victoria antes del plazo y con el tope `tramosDeMargenMax`; líneas calculadas desde config.puntuacion; el total es la suma de las líneas por el multiplicador del modo (`modos.muertePermanente.multPuntuacion` con muerte permanente); ida y vuelta sin pérdida; abandonar deja fase fin y resultado abandono.
- **Evidencia:** `tests/evidence/<fecha>/TC-454/margen.json`, `tests/evidence/<fecha>/TC-454/puntuacion.json`, `tests/evidence/<fecha>/TC-454/guardado.json`.
