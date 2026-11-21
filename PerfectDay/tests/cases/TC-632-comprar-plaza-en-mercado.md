---
id: TC-632
type: test
title: "Comprar una plaza en el mercado sube el contador y el máximo de la batalla siguiente"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-067, HU-069, HU-051, ESP-012]
  implemented_by: [tests/e2e/v2-senda-plazas.spec.ts]
  related: [DEC-069]
---

# TC-632 — Comprar una plaza en el mercado sube el contador y el máximo de la batalla siguiente

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-067]], [[HU-069]], [[HU-051]]
- **Datos de prueba:** mercado con cuatro unidades y 999 provisiones; precio de `slotOffer`.
- **Pasos:** comprar la plaza y confirmar; salir; desplegar en la batalla siguiente.
- **Resultado esperado:** la confirmación dice «provisiones antes → después»; la cabecera pasa a una plaza más y las provisiones bajan el precio; en la batalla siguiente el máximo es una unidad más.
- **Evidencia:** `tests/evidence/<fecha>/TC-632/`: `NN-confirmar-plaza.png`, `NN-plaza-comprada.png`, `NN-batalla-siguiente-con-una-plaza-mas.png`.
