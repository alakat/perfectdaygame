---
id: TC-715
type: test
title: "Ficha de una unidad que ya no existe: se cierra y avisa"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-062, ESP-012]
  implemented_by: [apps/client/test/senda.test.ts]
  related: [DEC-079]
---

# TC-715 — Ficha de una unidad que ya no existe: se cierra y avisa

- **Tipo:** camino alternativo (error)
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-062]]
- **Datos de prueba:** `nueva()` y `conMuerta(run, u1)` de `tests/e2e/senda-fixtures.ts`.
- **Pasos:** comprobar `fichaVigente` con la ficha de u1 viva, muerta, una ficha rival y ninguna.
- **Resultado esperado:** viva: sigue abierta sin aviso; muerta: se cierra con un aviso que la nombra («su ficha se ha cerrado»), que la pantalla enseña en `senda-ficha-muerta`; la ficha rival no depende de la compañía.
- **Evidencia:** `tests/evidence/<fecha>/TC-715/`: `ficha-vigente.json`.
