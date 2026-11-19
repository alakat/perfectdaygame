---
id: TC-525
type: test
title: "Recargar a mitad de batalla la retoma en el mismo punto y con la misma luz"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-retomar.spec.ts]
  related: [DEC-054]
---

# TC-525 — Recargar a mitad de batalla la retoma en el mismo punto y con la misma luz

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** despliegue de victoria segura de noche. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** desplegar; terminar dos activaciones propias; recargar la página y continuar.
- **Resultado esperado:** la batalla se retoma (aviso y `data-retomada`), con la misma luz, el mismo reloj de partida y el mismo registro de eventos guardado.
- **Evidencia:** `tests/evidence/<fecha>/TC-525/`: `01-a-mitad-de-batalla.png`, `02-retomada-en-el-mismo-punto.png`.
