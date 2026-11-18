---
id: TC-390
type: test
title: "Los puzles empaquetados tienen solución dentro del límite y no con una activación menos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-390 — Los puzles empaquetados tienen solución dentro del límite y no con una activación menos

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, motor real)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** los puzles de `apps/client/src/game/puzzles/puzzles.json` (`alcance`, `distancia`, `contraataque` y `concentrar`; `distancia` sustituye a `dos-golpes` en el carril H) con el catálogo y los mapas empaquetados.
- **Pasos:** validar los puzles; resolver cada uno con su límite y con una activación menos; jugar la solución en una conexión local con el rival en manos de la IA.
- **Resultado esperado:** ningún puzle rechazado; cada uno tiene al menos una solución dentro del límite y ninguna con una activación menos, sin cortar la búsqueda; la solución jugada de verdad deja el puzle resuelto sin pasar del límite.
- **Evidencia:** `tests/evidence/<fecha>/TC-390/` (solucionador.json con soluciones, posiciones exploradas, tiempo y solución en texto).
