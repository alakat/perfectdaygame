---
id: TC-737
type: test
title: "La opción no disponible se ve apagada, con su icono y su motivo"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-044, ESP-012]
  implemented_by: [tests/e2e/v2-senda-encrucijada.spec.ts]
  related: [DEC-061]
---

# TC-737 — La opción no disponible se ve apagada, con su icono y su motivo

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** `enEncuentro` de un encuentro con una opción con coste en provisiones y la senda sin provisiones.
- **Pasos:** abrir la encrucijada y leer la opción impagable.
- **Resultado esperado:** la opción se ve apagada (no oculta), con su icono y el del coste, el botón desactivado y su motivo visible con el código de `pendiente`.
- **Evidencia:** `tests/evidence/<fecha>/TC-737/`: `NN-opcion-no-disponible.png`.
