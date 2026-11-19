---
id: TC-459
type: test
title: "Semilla no válida en el campo y en la URL"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-inicio.spec.ts]
  related: [DEC-054]
---

# TC-459 — Semilla no válida en el campo y en la URL

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** ?modo=senda&semilla=abc; semillas escritas «12ab», «4294967296» y «-5». Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** abrir con la semilla de URL no válida; escribir cada semilla no válida y pulsar «Senda nueva»; aceptar la semilla propuesta.
- **Resultado esperado:** aparece senda-semilla-error con el texto escrito y una semilla propuesta válida; no se crea la senda (localStorage vacío y sin elección de compañía); al aceptar la propuesta, la elección de compañía usa esa semilla.
- **Evidencia:** `tests/evidence/<fecha>/TC-459/`: `01-semilla-de-la-url-no-valida.png`, `02-semilla-no-valida-con-propuesta.png`, `03-propuesta-aceptada.png`.
