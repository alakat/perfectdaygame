---
id: TC-727
type: test
title: "Con una sola opción se explica por qué; recargar sin confirmar mantiene el ascenso"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-064, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ascenso.spec.ts]
  related: [DEC-079]
---

# TC-727 — Con una sola opción se explica por qué; recargar sin confirmar mantiene el ascenso

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-064]]
- **Datos de prueba:** `enAscenso([a])`: el ascenso con una sola opción ofrecida.
- **Pasos:** leer la elección; pulsar la opción sin confirmar; recargar y continuar.
- **Resultado esperado:** una sola tarjeta y el texto «Solo puede subir…»; «qué cambia» ya se ve y se puede confirmar; tras recargar sin confirmar, la senda sigue en el mismo punto del ascenso, sin opción elegida y sin el punto aplicado.
- **Evidencia:** `tests/evidence/<fecha>/TC-727/`: `NN-una-sola-opcion.png`, `NN-ascenso-pendiente-tras-recargar.png`.
