---
id: DS-007
type: dataset
title: "Paquetes de unidad de F4 para validación, point-buy y publicación (carril S)"
status: vigente
tags: [dataset, f4, unidades, point-buy, validacion]
relations:
  traces_to: [ESP-006, REQ-022, REQ-023, REQ-024, HU-017, HU-018]
  refines: [DS-006]
  related: [DEC-036, DEC-037, DEC-038]
---

# DS-007 — Paquetes de unidad de F4 (carril S)

- **Ubicación:** `tests/data/f4/` (derivados de `unit-bundle-valido.json` de [[DS-006]], cuyo `baseCost` pasa de 16 a 28 para cubrir el coste mínimo real, 25).
- **`unit-bundle-coste-insuficiente.json`:** el Ballestero válido con `baseCost` 10 → `COSTE_INSUFICIENTE` en `unit.baseCost` (mínimo 25).
- **`unit-bundle-fuera-de-balance.json`:** ATQ 8 (máximo 6) y suma de atributos 24 (máximo 20) → `LIMITE_BALANCE` en `unit.baseAttrs.ATQ` y `unit.baseAttrs`.
- **`unit-bundle-nombre-prohibido.json`:** nombre «M1erda de ballestero» y descripción con un insulto → `TEXTO_NO_PERMITIDO` en `unit.name` y `unit.description` (filtro de nombres con cifras como letras).
- **`unit-bundle-referencia-ajena.json`:** acción `weapon.pdeadbeef00_otra_ballesta` (arma de otro jugador, fuera del catálogo base) y contraataque `spell.heal` → `REFERENCIA_INEXISTENTE`, `TIPO_REFERENCIA` y `BORRADOR_SIN_USO` (la ballesta del paquete queda sin usar).
- **`unit-bundle-hechicera.json`:** maga con dos hechizos nuevos (`draft.rayo`, daño con `castUt` 10; `draft.escarcha`, estado paralizado con `castUt` 6) y un apoyo nuevo (`draft.aura`, +1 AM); coste base 40 → válido.
- **Uso:** TC-133..TC-136 y TC-302..TC-315 (packages/content, packages/ai y apps/server).
