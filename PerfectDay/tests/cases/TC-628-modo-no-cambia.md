---
id: TC-628
type: test
title: "Con la senda empezada no hay selector de modo"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [tests/e2e/v2-senda-modo.spec.ts]
  related: [DEC-080]
---

# TC-628 — Con la senda empezada no hay selector de modo

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-053]]
- **Datos de prueba:** semilla 103 y crónica completa.
- **Pasos:** empezar una senda; recargar; continuar.
- **Resultado esperado:** ni en el juego, ni en el inicio con la senda guardada, ni tras continuar hay selector de modo; la senda sigue con muerte permanente.
- **Evidencia:** `tests/evidence/<fecha>/TC-628/`: `NN-juego-sin-selector.png`, `NN-inicio-sin-selector.png`, `NN-continuada-sin-selector.png`.
