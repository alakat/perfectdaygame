---
id: TC-669
type: test
title: "Una acción no disponible se ve apagada con su motivo, nunca oculta"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-669 — Una acción no disponible se ve apagada con su motivo, nunca oculta

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-062]] (carril U, ESP-012 §7.1, tarea U1-06)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900.
- **Pasos:** mirar el arma al empezar (nadie al alcance); esperar hasta una unidad que puede mover, mover y mirar «Mover».
- **Resultado esperado:** el arma sigue visible, apagada, con «Sin objetivo al alcance» debajo y enlazado con `aria-describedby`; tras mover, «Mover» queda desactivado con «Ya ha movido». La «Ficha completa» de una unidad caída la comprueba [[TC-674]].
- **Evidencia:** `tests/evidence/<fecha>/TC-669/`: capturas numeradas por paso (`NN-<paso>.png`).
