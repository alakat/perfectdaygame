---
id: TC-1142
type: test
title: "Puzles: el objetivo «Elimina a X» con el nombre de la unidad"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, puzles, a-23]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-reto-puzles.test.ts, apps/client/test/ola2-puzles.test.ts, apps/client/src/game/puzzles/index.ts]
  related: [DEC-115, DEC-050]
---

# TC-1142 — Puzles: el objetivo «Elimina a X» con el nombre de la unidad

- **Tipo:** camino feliz y alternativo (nombres repetidos, código inexistente)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-23 (vocabulario único: nombres y no códigos).
- **Datos de prueba:** Primer puzle empaquetado con objetivo `eliminar B1`; variante con dos enemigos iguales.
- **Pasos:** `objectiveText` y `nombreObjetivo`.
- **Resultado esperado:** «Elimina a <nombre>» sin «B1»; dos iguales se numeran («Soldado 1», «Soldado 2»); un código que no existe es «unidad».
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
