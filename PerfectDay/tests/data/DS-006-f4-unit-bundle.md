---
id: DS-006
type: dataset
title: "Paquetes de unidad de F4 (válido e inválido)"
status: vigente
tags: [dataset, f4, unidades, editor]
relations:
  traces_to: [ESP-006, REQ-022, REQ-023, HU-016]
  related: [DEC-016]
---

# DS-006 — Paquetes de unidad de F4

- **Ubicación:** `tests/data/f4/`
- **`unit-bundle-valido.json`:** unidad nueva «Ballestero» (clase arquero) con un arma nueva `draft.ballesta` (alcance manhattan 2-4, preparación 6 UT) y el cuchillo original como segunda acción y contraataque. Las primitivas del borrador van en línea.
- **`unit-bundle-invalido.json`:** el mismo paquete con `ATQ = 15` (máximo 10) y fuerza del arma 12 (máximo 10).
- **Resultado esperado:** el válido pasa `validateUnitBundle`; el inválido se rechaza con `FieldError` en `unit.baseAttrs.ATQ` y `weapons[0].strength`.
- **Uso:** test de contrato de `packages/content` ([[ESP-006]] §3.1) y, más adelante, los casos TC-131..TC-134.
