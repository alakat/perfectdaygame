---
id: TC-1143
type: test
title: "Puzles: por qué se falló, desde el núcleo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, puzles, a-23]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-reto-puzles.test.ts, packages/ai/src/puzzleFallo.ts, apps/client/src/game/puzzles/index.ts]
  related: [DEC-115, DEC-079]
---

# TC-1143 — Puzles: por qué se falló, desde el núcleo

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-23.
- **Datos de prueba:** Estado inicial del primer puzle; variantes terminadas con victoria del rival y sin ganador.
- **Pasos:** `puzzleFailure(puzzle, state, usadas)` y `textoFallo`.
- **Resultado esperado:** Pasarse del límite → `limite`, con quien sigue en pie por su nombre y «N de M PV»; derrota → `derrota` (cita al rival); fin sin ganador → `fin`; en curso → null y texto vacío.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
