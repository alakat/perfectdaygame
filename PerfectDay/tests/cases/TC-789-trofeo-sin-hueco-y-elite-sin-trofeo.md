---
id: TC-789
type: test
title: "Sin ninguna unidad con hueco de acción el trofeo no se puede elegir; sin enseñanzas en el rival no hay trofeo"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ensenanzas-rival.spec.ts]
  related: [DEC-057, DEC-079]
---

# TC-789 — Sin ninguna unidad con hueco de acción el trofeo no se puede elegir; sin enseñanzas en el rival no hay trofeo

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-068]]
- **Datos de prueba:** `enBotinConTrofeo(sinHuecosDeAccion)`: la misma élite con todas las unidades en `ensenanzas.accionesMax` antes de la batalla; `enBotinSinTrofeo()`: élite cuyo rival reducido no lleva ninguna enseñanza de rival.
- **Pasos:** continuar la senda en la recompensa con trofeo; comprobar la carta; sustituir el guardado por la élite sin trofeo.
- **Resultado esperado:** el botón de la carta «Trofeo» está desactivado y, si la pieza es un arma o un hechizo, la carta dice «Ninguna unidad tiene un hueco de acción libre (máximo N)» con N leído de la configuración; no aparece «Continuar»; en la élite sin enseñanzas de rival no hay ninguna carta «Trofeo».
- **Evidencia:** `tests/evidence/<fecha>/TC-789/`: `NN-trofeo-sin-hueco.png`, `NN-elite-sin-trofeo.png`.
