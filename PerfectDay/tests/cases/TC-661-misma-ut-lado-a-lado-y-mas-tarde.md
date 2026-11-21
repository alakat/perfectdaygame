---
id: TC-661
type: test
title: "Las unidades de una misma UT se ven lado a lado dentro de un corchete; «más tarde»"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-661 — Las unidades de una misma UT se ven lado a lado dentro de un corchete; «más tarde»

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.1, tarea U1-02)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900: las cinco unidades de cada bando esperan en la misma UT. Para «más tarde», el Lancero A3 mueve y se señala «¡A por ellos!».
- **Pasos:** contar y medir las fichas del carril de arriba en +0 y el corchete; esperar hasta la primera unidad que puede mover; mover; señalar «¡A por ellos!».
- **Resultado esperado:** hay tres o más fichas visibles en +0, sin solaparse y en orden de actuación de izquierda a derecha, todas dentro de un `tl-grupo`; tras mover y señalar «¡A por ellos!», la próxima activación (si falla) cae más allá de +30 y el fantasma aparece en «más tarde» con su UT relativa.
- **Evidencia:** `tests/evidence/<fecha>/TC-661/`: capturas numeradas por paso (`NN-<paso>.png`).
