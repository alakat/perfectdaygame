---
id: TC-740
type: test
title: "Una compañía bloqueada enseña sus retratos apagados y no se puede elegir"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, HU-041, ESP-012]
  implemented_by: [tests/e2e/v2-senda-inicio-fin.spec.ts]
  related: [DEC-080]
---

# TC-740 — Una compañía bloqueada enseña sus retratos apagados y no se puede elegir

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-053]], [[HU-041]]
- **Datos de prueba:** crónica sin ningún desbloqueo (`cronicaCon([])`): este caso no inyecta `cronicaCompleta`.
- **Pasos:** abrir La Senda, pulsar «Nueva senda» y leer la primera compañía con desbloqueo.
- **Resultado esperado:** la compañía se marca bloqueada, enseña un retrato por unidad apagados (escala de grises), el texto «Bloqueada» con su requisito y el botón desactivado.
- **Evidencia:** `tests/evidence/<fecha>/TC-740/`: `NN-compania-bloqueada.png`.
