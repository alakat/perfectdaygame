---
id: TC-585
type: test
title: "Descanso sin provisiones"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [packages/senda/test/v2-reloj.test.ts]
  related: [DEC-065]
---

# TC-585 — Descanso sin provisiones

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-049]]
- **Datos de prueba:** Configuración de prueba con 10 tramos por franja y alto de 3 tramos; compañía a 1 PV y 0 provisiones en el tramo 5.
- **Pasos:** descansar (alto) sin provisiones.
- **Resultado esperado:** sin provisiones el descanso gasta sus tramos sin curar ni cobrar.
- **Evidencia:** `tests/evidence/<fecha>/TC-585/` (descanso-sin-provisiones.json)
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
