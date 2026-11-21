---
id: TC-631
type: test
title: "Desplegar con 3 plazas y 4 unidades: la cuarta queda en la reserva y no cabe sin sacar a otra"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-067, ESP-012]
  implemented_by: [tests/e2e/v2-senda-plazas.spec.ts]
  related: [DEC-069]
---

# TC-631 — Desplegar con 3 plazas y 4 unidades: la cuarta queda en la reserva y no cabe sin sacar a otra

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-067]]
- **Datos de prueba:** «guardia» con una cuarta unidad (copia de una suya, `companiaLlena` recortada a 4), de día, en el despliegue de la primera batalla; oferta de plaza de `slotOffer`.
- **Pasos:** leer las plazas y la propuesta; intentar meter a la cuarta; abrir el candado; cambiar la primera por la cuarta; desplegar.
- **Resultado esperado:** plazas 1 a 3 ocupadas, la 4 «siguiente» con su precio y las demás bloqueadas; «En batalla: 3 de 3»; la cuarta en «Reserva · no gana Experiencia»; meterla muestra el aviso de plazas llenas de ESP-011 §5.6; el candado abre un cuadro con el precio y sin botón de compra; tras el cambio se despliega a la cuarta y no a la primera.
- **Evidencia:** `tests/evidence/<fecha>/TC-631/`: `NN-propuesta-de-despliegue.png`, `NN-plazas-llenas-y-candado.png`, `NN-batalla-con-la-cuarta.png`.
