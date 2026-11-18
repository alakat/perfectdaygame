---
id: TC-420
type: test
title: "La poda del solucionador no cambia los resultados"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-420 — La poda del solucionador no cambia los resultados

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, motor real)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril H)
- **Datos de prueba:** los puzles empaquetados y el antiguo `dos-golpes` como referencia fija dentro del test.
- **Pasos:** resolver `dos-golpes` en modo exhaustivo y con límite 1; resolver cada puzle en modo exhaustivo, en modo «primera solución» y con una activación menos.
- **Resultado esperado:** `dos-golpes` da exactamente 6135 soluciones y 18192 posiciones (límite 2) y 0 soluciones y 126 posiciones (límite 1), los números medidos antes del cambio; «primera solución» coincide con el modo exhaustivo en si hay solución y devuelve una secuencia; con una activación menos no hay solución.
- **Evidencia:** `tests/evidence/<fecha>/TC-420/` (rendimiento.json con soluciones, posiciones y milisegundos de cada modo).
