---
id: TC-689
type: test
title: "Derrota en un asalto y sin unidades para el siguiente"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-asaltos.test.ts]
  related: [DEC-068]
---

# TC-689 — Derrota en un asalto y sin unidades para el siguiente

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** jefe del acto 1 de la semilla 3.
- **Pasos:** ganar el primer asalto y perder el segundo; en otra senda, ganar el primer asalto con todas las unidades caídas.
- **Resultado esperado:** perder el segundo asalto termina la senda (fin, derrota) sin avanzar el reloj, con batallaResuelta no ganada y la suma de UT; si no queda ninguna unidad para el siguiente asalto, también derrota.
- **Evidencia:** `tests/evidence/<fecha>/TC-689/` (derrota-asalto-2.json, sin-unidades.json)
