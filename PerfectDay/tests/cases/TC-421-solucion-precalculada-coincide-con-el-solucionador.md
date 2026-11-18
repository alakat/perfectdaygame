---
id: TC-421
type: test
title: "La solución precalculada de cada puzle coincide con la del solucionador"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-421 — La solución precalculada de cada puzle coincide con la del solucionador

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, motor real)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril H)
- **Datos de prueba:** `apps/client/src/game/puzzles/puzzles.json` con su campo `solved`; un puzle sin `solved`.
- **Pasos:** resolver cada puzle y comparar solución, número de soluciones y posiciones con lo guardado; describir la solución guardada en texto; pedir la solución de un puzle sin datos.
- **Resultado esperado:** lo guardado es idéntico a lo recalculado y se describe paso a paso; sin datos, no hay solución que mostrar (null) y no se lanza nada. Con `PD_PUZLES_ESCRIBIR=1` el test regenera el JSON.
- **Evidencia:** `tests/evidence/<fecha>/TC-421/` (soluciones-guardadas.json con los pasos en texto).
