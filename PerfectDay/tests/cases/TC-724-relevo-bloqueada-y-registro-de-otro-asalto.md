---
id: TC-724
type: test
title: "Una unidad bloqueada no se puede elegir y un registro de otro asalto se descarta"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [tests/e2e/v2-senda-relevo.spec.ts]
  related: [DEC-079]
---

# TC-724 — Una unidad bloqueada no se puede elegir y un registro de otro asalto se descarta

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-052]]
- **Datos de prueba:** `enRelevo()`; después, la senda en batalla del asalto 2 con un registro de la misma parada y semilla pero `asalto: 1`.
- **Pasos:** intentar marcar la unidad bloqueada; sustituir guardado y registro y continuar; terminar una activación.
- **Resultado esperado:** la casilla de la bloqueada está desactivada y sigue sin marcar; el registro del asalto 1 no se retoma (`data-retomada=false`) y la clave se rehace con `asalto: 2`.
- **Evidencia:** `tests/evidence/<fecha>/TC-724/`: `NN-unidad-bloqueada.png`, `NN-registro-de-otro-asalto-descartado.png`.
