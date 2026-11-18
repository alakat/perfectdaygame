---
id: TC-381
type: test
title: "Pronóstico: sin contraataque, golpe letal, hechizos y sin objetivo"
status: vigente
tags: [test, alternativo, nivel-unitario, ola-2, pronostico]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola2-pronostico.test.ts]
  related: [DEC-048]
---

# TC-381 — Pronóstico: sin contraataque, golpe letal, hechizos y sin objetivo

- **Tipo:** caminos alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** arquero contra soldado a distancia; soldado contra soldado con 1 PV; mago con «Proyectil mágico»; sanador con «Cura» sobre un aliado herido; asesino con daga envenenadora; goliat con hacha (ataque preparado).
- **Pasos:** calcular el pronóstico de cada escena y compararlo con el motor donde aplica; pedir pronóstico sobre casilla vacía, fuera de alcance, arma ajena o inexistente y sin activación.
- **Resultado esperado:** arco: sin contraataque; letal: muerte segura, 0 PV y sin contraataque; hechizo: probabilidad de fallo del catálogo y mínimo 0; cura: sube PV sin pasar del máximo; estado y ataque preparado anunciados; sin objetivo válido el pronóstico es `null`.
- **Evidencia:** `tests/evidence/<fecha>/TC-381/` (JSON).
