---
id: TC-460
type: test
title: "Confirmación antes de sustituir una senda guardada"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-inicio.spec.ts]
  related: [DEC-054]
---

# TC-460 — Confirmación antes de sustituir una senda guardada

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** senda guardada (semilla 20261119, primera compañía) inyectada con serializeRun; semilla nueva 777. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** pulsar «Senda nueva» con la guardada; cancelar; volver a pulsar y confirmar; elegir compañía.
- **Resultado esperado:** se pide confirmación; cancelar deja «Continuar» y el guardado intacto; confirmar lleva a la elección de compañía sin borrar todavía el guardado, que solo se sustituye al elegir compañía.
- **Evidencia:** `tests/evidence/<fecha>/TC-460/`: `01-confirmacion-pedida.png`, `02-cancelado-se-conserva.png`, `03-confirmado-senda-nueva.png`.
