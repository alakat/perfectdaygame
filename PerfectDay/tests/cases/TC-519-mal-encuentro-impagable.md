---
id: TC-519
type: test
title: "Mal encuentro con una opción impagable"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-noche.spec.ts]
  related: [DEC-054]
---

# TC-519 — Mal encuentro con una opción impagable

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** mal encuentro de marcha con una opción con coste (se busca la semilla) y 0 provisiones. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; comprobar las dos opciones; elegir la que se puede pagar.
- **Resultado esperado:** la opción con coste está desactivada con motivo PROVISIONES_INSUFICIENTES; la otra se puede elegir y lleva a la parada de destino.
- **Evidencia:** `tests/evidence/<fecha>/TC-519/`: `01-opcion-impagable-desactivada.png`, `02-la-otra-opcion-elegida.png`.
