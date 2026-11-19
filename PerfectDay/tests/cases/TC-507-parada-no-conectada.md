---
id: TC-507
type: test
title: "Una parada no conectada no se puede elegir y explica por qué"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-042, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-507 — Una parada no conectada no se puede elegir y explica por qué

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-042]]
- **Datos de prueba:** senda tras la primera parada en la que alguna parada de la etapa 2 no tiene camino desde ella (se busca la semilla). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; localizar la parada sin camino; intentar pulsarla.
- **Resultado esperado:** su botón está desactivado, no enseña llegada y explica «No hay camino…»; las de etapas lejanas explican «Aún no…»; el guardado no cambia.
- **Evidencia:** `tests/evidence/<fecha>/TC-507/`: `01-parada-sin-camino-desactivada.png`, `02-senda-sin-cambios.png`.
