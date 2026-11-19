---
id: TC-512
type: test
title: "Mercado sin provisiones o con la compañía llena"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-512 — Mercado sin provisiones o con la compañía llena

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** mercado con 0 provisiones; mercado con la compañía completa (`compania.max`) y provisiones de sobra. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar con cada guardado.
- **Resultado esperado:** sin provisiones, todo artículo con precio está desactivado con motivo PROVISIONES_INSUFICIENTES en español; con la compañía llena, los reclutas están desactivados con motivo COMPANIA_LLENA.
- **Evidencia:** `tests/evidence/<fecha>/TC-512/`: `01-sin-provisiones.png`, `02-compania-llena.png`.
