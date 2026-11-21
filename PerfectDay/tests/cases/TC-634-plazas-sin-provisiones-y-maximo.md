---
id: TC-634
type: test
title: "Sin provisiones dice cuánto falta; plazas llenas; con el máximo de plazas"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-067, HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-plazas.spec.ts]
  related: [DEC-069]
---

# TC-634 — Sin provisiones dice cuánto falta; plazas llenas; con el máximo de plazas

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-067]], [[HU-069]]
- **Datos de prueba:** mercado sin provisiones; la misma senda con `conPlazas(plazasMax)` en un mercado y en un despliegue.
- **Pasos:** intentar comprar sin provisiones; abrir el mercado y el despliegue con el máximo.
- **Resultado esperado:** sin provisiones el botón está desactivado y el motivo dice «Faltan N.» con N = precio; con el máximo el mercado no vende plaza y el despliegue dice «Máximo de plazas» sin candado.
- **Evidencia:** `tests/evidence/<fecha>/TC-634/`: `NN-sin-provisiones.png`, `NN-mercado-sin-plaza.png`, `NN-despliegue-con-el-maximo.png`.
