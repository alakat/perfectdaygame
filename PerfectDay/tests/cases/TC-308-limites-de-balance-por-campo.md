---
id: TC-308
type: test
title: "Los límites de rules.balance se aplican por campo"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-017, REQ-023]
  depends_on: [DS-007]
  related: [DEC-038]
---

# TC-308 — Los límites de rules.balance se aplican por campo

- **Tipo:** camino feliz y camino de error
- **Nivel:** unitario (Vitest: packages/content/src/pointBuy.test.ts)
- **Trazabilidad:** [[HU-017]], [[REQ-023]] · [[DEC-038]] · [[ESP-006]]
- **Datos de prueba:** `unit-bundle-fuera-de-balance.json`; variantes del válido con alcance cuadrado de radio 5 (120 casillas), fuerza 9 y forma min > max. Data sets: [[DS-007]].
- **Pasos:** `validateUnitBundle` de cada paquete.
- **Resultado esperado (camino feliz):** El paquete válido está dentro de los límites.
- **Resultado esperado (camino de error):** `LIMITE_BALANCE` en `unit.baseAttrs.ATQ`, `unit.baseAttrs` (suma), `weapons[0].reach` y `weapons[0].strength`; `FORMA_INVALIDA` en `weapons[0].reach`.
- **Evidencia:** `tests/evidence/<fecha>/TC-308/` (`fuera-de-balance.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
