---
id: TC-995
type: test
title: "Los puzles tienen solución con las reglas v2"
status: vigente
tags: [test, happy-path, nivel-unitario, exp-ola2, reglas-v2]
relations:
  traces_to: [ESP-013]
  implemented_by: [apps/client/test-v2/reglas-v2.test.ts, apps/client/src/game/puzzles/puzzles.v2.json, apps/client/src/game/puzzles/index.ts]
  related: [DEC-096]
---

# TC-995 — Los puzles tienen solución con las reglas v2

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-013]] (núcleo del daño v2 y conjunto de reglas conmutable).
- **Datos de prueba:** los cuatro puzles de `puzzles.v2.json` con el catálogo v2.
- **Pasos:** cargar los puzles y resolver cada uno con el solucionador, con su límite y con una activación menos.
- **Resultado esperado:** se cargan los datos de v2, los cuatro válidos y con PV de dos cifras; cada uno tiene solución dentro del límite y no con una activación menos, y su solución guardada coincide con la del solucionador.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-995/`.
