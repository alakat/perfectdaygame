---
id: TC-496
type: test
title: "Malos encuentros"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [packages/senda/test/bad.test.ts]
---

# TC-496 — Malos encuentros

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** contexto lineal de prueba con los malos encuentros reales (ids únicos) y probabilidad 0 o 1; reloj en tramos, un tramo después del inicio de la franja de día (día 1) o de noche (día 2), calculado con `tramosPorFranja`.
- **Pasos:** marchar de día y de noche; acampar al raso; resolver cada mal encuentro real por todas sus opciones.
- **Resultado esperado:** de día no sale; de noche y al raso con probabilidad 1 sale, y tras elegir se completa la marcha (tramos de la marcha más los de la opción) o el descanso; arrivals() y restOptions() anuncian el riesgo real; todos se resuelven.
- **Evidencia:** `tests/evidence/<fecha>/TC-496/marcha-nocturna.json`, `tests/evidence/<fecha>/TC-496/malos-encuentros-reales.json`.
