---
id: TC-324
type: test
title: "Calculadora de daño esperado"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-324 — Calculadora de daño esperado

- **Tipo:** camino feliz + error
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-016]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** Arco, arquero y goliat del catálogo original.
- **Pasos:** `expectedStrike` frente a la media manual de `strikeOutcome` de rules-core; más fuerza; arma sin daño posible.
- **Resultado esperado:** Coincide con la media de rules-core sobre la malla de tiradas, crece con la fuerza; sin daño, golpes para derribar = «nunca».
- **Evidencia:** `tests/evidence/<fecha>/TC-324/` (JSON/TXT generados por el test, cuando aplica).
