---
id: TC-356
type: test
title: "Las recetas de sonido son válidas y cada evento suena como le toca"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola1-tablero.test.ts]
  related: [DEC-042]
---

# TC-356 — Las recetas de sonido son válidas y cada evento suena como le toca

- **Tipo:** camino feliz y alternativo
- **Nivel:** Unitario (Vitest)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** las diez recetas de `recipes.ts`; eventos de dominio construidos a mano; oyente que controla el bando A.
- **Pasos:** validar cada receta (voces, duración, ganancias, frecuencias); pasar cada evento por `soundFor`.
- **Resultado esperado:** toda receta tiene voces, dura menos de 2 s y no usa frecuencias 0; golpe, fallo, crítico, hechizo, curación, paso, muerte, tu turno, victoria y derrota salen del evento correspondiente; el turno del rival y los eventos sin efecto no suenan; un final sin ganador suena a derrota.
- **Evidencia:** `tests/evidence/<fecha>/TC-356/` (`recetas.json`, `mapeo.json`).
