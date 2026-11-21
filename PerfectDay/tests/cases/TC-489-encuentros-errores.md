---
id: TC-489
type: test
title: "Opciones no disponibles, seguir y sorteos visibles y ocultos"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/encounters.test.ts]
---

# TC-489 — Opciones no disponibles, seguir y sorteos visibles y ocultos

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** configuraciones de prueba: opción de solo quitar sin nada que quitar, «La ermita» sin provisiones ni maldiciones, reliquia «azar» directa y maldición «azar» dentro de un azar, unidad con el hueco de aflicciones lleno y unidad con Desánimo.
- **Pasos:** entrar en la encrucijada y elegir opciones no válidas.
- **Resultado esperado:** OBJETIVO_INVALIDO y FALTA_UNIDAD; sin opciones disponibles aparece «seguir»; el «azar» directo aparece resuelto y el anidado no; «poner» que no cabe no hace nada; experiencia a una elegida con Desánimo (sinExperiencia), OBJETIVO_INVALIDO.
- **Evidencia:** `tests/evidence/<fecha>/TC-489/seguir.json`.
