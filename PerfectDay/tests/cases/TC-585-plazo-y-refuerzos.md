---
id: TC-585
type: test
title: "Plazo vencido, refuerzos y descanso sin provisiones"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [packages/senda/test/v2-reloj.test.ts]
  related: [DEC-065]
---

# TC-585 — Plazo vencido, refuerzos y descanso sin provisiones

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-049]]
- **Datos de prueba:** Configuración de prueba con plazo 100, una unidad de refuerzo por cada 6 tramos y tope 3.
- **Pasos:** deadlineReinforcements en varios relojes; llegar a una parada pasado el plazo; cruzar el plazo con altos; descansar sin provisiones.
- **Resultado esperado:** 0 refuerzos hasta el plazo incluido y después 1, 2 y 3 como máximo; la llegada y el rival traen esas unidades de reloj.recargo.unidad en el primer asalto con el aviso refuerzos; plazoVencido sale una vez y la senda sigue; sin provisiones el descanso gasta sus tramos sin curar ni cobrar.
- **Evidencia:** `tests/evidence/<fecha>/TC-585/` (refuerzos.json)
