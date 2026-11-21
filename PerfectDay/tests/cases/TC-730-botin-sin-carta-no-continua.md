---
id: TC-730
type: test
title: "Sin carta elegida (o sin su unidad) no se continúa, y recargar no aplica nada"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-botin.spec.ts]
  related: [DEC-079]
---

# TC-730 — Sin carta elegida (o sin su unidad) no se continúa, y recargar no aplica nada

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-050]], [[HU-068]]
- **Datos de prueba:** `enBotin()` con la opción de Experiencia a una unidad elegida en primer lugar.
- **Pasos:** abrir el botín; elegir la carta de Experiencia; elegir la unidad; recargar sin continuar.
- **Resultado esperado:** sin carta no hay «Continuar» y se dice «Elige una carta para continuar.»; con la carta y sin unidad, tampoco, y se pide la unidad; con las dos aparece «Continuar»; tras recargar, el botín sigue pendiente y la Experiencia no ha cambiado.
- **Evidencia:** `tests/evidence/<fecha>/TC-730/`: `NN-sin-carta.png`, `NN-carta-sin-unidad.png`, `NN-carta-y-unidad.png`, `NN-recargado-sin-aplicar.png`.
