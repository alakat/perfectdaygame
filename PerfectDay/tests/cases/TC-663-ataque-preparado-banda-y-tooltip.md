---
id: TC-663
type: test
title: "Un ataque preparado es una banda del inicio al impacto con su tooltip"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-663 — Un ataque preparado es una banda del inicio al impacto con su tooltip

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.1, tarea U1-03)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900, jugado con «Jugada de la IA» hasta que un Goliath prepara el hacha.
- **Pasos:** localizar la ficha del ataque preparado y su banda; pasar el ratón por la ficha.
- **Resultado esperado:** la banda del atacante es rayada, termina en la UT del impacto con el icono de impacto, empieza antes y apunta al mismo objetivo; la ficha lleva superpuesto el retrato del objetivo; el tooltip dice cuándo empezó, en qué UT impacta y sobre quién, y qué lo anula.
- **Evidencia:** `tests/evidence/<fecha>/TC-663/`: capturas numeradas por paso (`NN-<paso>.png`).
