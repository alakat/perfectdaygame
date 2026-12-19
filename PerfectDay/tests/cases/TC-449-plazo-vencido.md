---
id: TC-449
type: test
title: "Plazo vencido y refuerzos del plazo"
status: obsoleto
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  related: [DEC-137]
  implemented_by: [packages/senda/test/clock.test.ts]
---

# TC-449 — Plazo vencido y refuerzos del plazo

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda.json real (solo invariantes); copia de prueba con plazo 100, recargo de 1 unidad por cada 6 tramos empezados hasta 3 y marchas de 10 tramos; reloj puesto en el tramo 98 para que la marcha cruce el plazo por 8 tramos.
- **Pasos:** calcular deadlineReinforcements antes del plazo, en el plazo exacto, un tramo después, en cada tramo de cambio y muy lejos; marchar cruzando el plazo y ganar la parada.
- **Resultado esperado:** 0 hasta el plazo incluido; después min(maxUnidades, ceil(retraso / tramosPorUnidad)) unidades (con la copia de prueba: 1, 1, 2, 2, 3, 3, 3 en los retrasos 1, 6, 7, 12, 13, 18 y 19); la senda sigue; la llegada y el rival anuncian 2 refuerzos, el primer asalto lleva las unidades reloj.recargo.unidad de rango 1 y el aviso «refuerzos»; plazoVencido una sola vez.
- **Evidencia:** `tests/evidence/<fecha>/TC-449/refuerzos.json`, `tests/evidence/<fecha>/TC-449/plazo-vencido.json`.

Retirado por DEC-137. La Senda ya no tiene plazo ni vigilia y el test se borró; ver [[TC-1419]].
