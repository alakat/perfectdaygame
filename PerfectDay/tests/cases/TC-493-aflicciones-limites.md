---
id: TC-493
type: test
title: "Límites de las aflicciones"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [packages/senda/test/afflictions.test.ts]
---

# TC-493 — Límites de las aflicciones

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** configuraciones de prueba con maxPorUnidad + 1 aflicciones, deltas de −50 y la compañía en vigilia (más de `vigilia.tramos` tramos sin acampar) con el hueco lleno.
- **Pasos:** poner aflicciones de más o repetidas; calcular atributos en vigilia.
- **Resultado esperado:** una más o una repetida no hacen nada; ningún atributo baja de 1; la vigilia no gasta hueco y no duplica su aflicción.
- **Evidencia:** `tests/evidence/<fecha>/TC-493/limites-aflicciones.json`.
