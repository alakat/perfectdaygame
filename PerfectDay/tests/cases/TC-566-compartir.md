---
id: TC-566
type: test
title: "El texto copiado es el de shareText"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-566 — El texto copiado es el de shareText

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda nueva abandonada; permisos de portapapeles. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; abandonar; copiar el texto.
- **Resultado esperado:** el texto mostrado y el copiado son los de shareText (tres líneas).
- **Evidencia:** `tests/evidence/<fecha>/TC-566/`: `01-texto-para-compartir.png`, `02-texto-copiado.png`.
