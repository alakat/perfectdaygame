---
id: TC-514
type: test
title: "Opción impagable desactivada y «El cofre sellado» con su probabilidad"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-514 — Opción impagable desactivada y «El cofre sellado» con su probabilidad

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** encrucijada con una opción con coste y 0 provisiones; encrucijada «El cofre sellado». Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar con cada guardado.
- **Resultado esperado:** la opción con coste está desactivada con motivo PROVISIONES_INSUFICIENTES y la otra se puede elegir; «Abrirlo» enseña el porcentaje de su efecto azar antes de elegir.
- **Evidencia:** `tests/evidence/<fecha>/TC-514/`: `01-opcion-impagable.png`, `02-cofre-con-su-probabilidad.png`.
