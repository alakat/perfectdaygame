---
id: TC-633
type: test
title: "En el campamento se compra una plaza y, con muerte permanente, se recluta"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-067, HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-plazas.spec.ts]
  related: [DEC-069, DEC-080]
---

# TC-633 — En el campamento se compra una plaza y, con muerte permanente, se recluta

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-067]], [[HU-069]]
- **Datos de prueba:** campamento de día con «guardia», muerte permanente y 999 provisiones.
- **Pasos:** comprar la plaza y confirmar; reclutar.
- **Resultado esperado:** la plaza se compra con su confirmación y la cabecera sube; la tarjeta del recluta se ve y reclutar suma una unidad a la compañía sin salir del campamento.
- **Evidencia:** `tests/evidence/<fecha>/TC-633/`: `NN-plaza-comprada-en-el-campamento.png`, `NN-recluta-en-el-campamento.png`.
