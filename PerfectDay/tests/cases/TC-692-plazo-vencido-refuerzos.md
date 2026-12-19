---
id: TC-692
type: test
title: "Plazo vencido: refuerzos en el primer asalto"
status: obsoleto
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-049, ESP-012]
  implemented_by: [packages/senda/test/v2-jefes.test.ts]
  related: [DEC-065, DEC-137]
---

# TC-692 — Plazo vencido: refuerzos en el primer asalto

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[HU-049]]
- **Datos de prueba:** senda.json real; semilla 7; llegada al plazo y dos unidades de recargo después.
- **Pasos:** generateRival de la primera parada de combate en el plazo y pasado el plazo; y con el plazo movido más allá.
- **Resultado esperado:** en el plazo, sin refuerzos; pasado, refuerzosPlazo = min(maxUnidades, 2), avisos incluye refuerzos y el primer asalto termina con esas unidades del recargo a rango 1 sin cambiar el resto.
- **Evidencia:** `tests/evidence/<fecha>/TC-692/` (plazo-vencido.json)

Retirado por DEC-137. La Senda ya no tiene plazo ni vigilia y el test se borró; ver [[TC-1419]].
