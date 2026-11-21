---
id: TC-488
type: test
title: "Encuentros y efectos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/encounters.test.ts]
---

# TC-488 — Encuentros y efectos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** todos los encuentros del senda.json real (ids únicos; los que dan experiencia cuestan provisiones y se juegan con provisiones de sobra); configuraciones de prueba con un único encuentro cuya opción lleva el efecto que se prueba.
- **Pasos:** resolver cada encuentro real por todas sus opciones; aplicar cada kind de Efecto salvo ensenanza con objetivos todas, elegida y azar.
- **Resultado esperado:** todo encuentro real se resuelve sin error; cada efecto cambia el estado como dice ESP-009 §3.1; las elegidas de una opción son la misma unidad; reloj suma sus tramos; experiencia suma a todas o a la elegida; azar con prob 0 y 1 elige la rama; marchaSiguiente (marcha = max(marchaMin, ceil(tramos × factor))) y modificadorSiguiente se gastan en lo siguiente.
- **Evidencia:** `tests/evidence/<fecha>/TC-488/encuentros-reales.json`, `tests/evidence/<fecha>/TC-488/efectos.json`.
