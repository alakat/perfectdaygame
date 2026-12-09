---
id: TC-1152
type: test
title: "Búsqueda en las reglas de La Senda"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, enciclopedia, a-22]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-enciclopedia.test.ts, apps/client/src/game/senda/reglasSenda.ts]
  related: [DEC-117]
---

# TC-1152 — Búsqueda en las reglas de La Senda

- **Tipo:** camino feliz y alternativo (sin resultados)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-22.
- **Datos de prueba:** «», «CICATRIZ», «relevo», «campamento», «dia perfecto», «zzzz-no-existe».
- **Pasos:** `buscarReglas(reglas, q)`.
- **Resultado esperado:** Vacía = todas; sin acentos ni mayúsculas encuentra modos, asaltos, descansos y día perfecto; sin coincidencias, lista vacía.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
