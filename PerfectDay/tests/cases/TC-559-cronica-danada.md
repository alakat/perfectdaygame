---
id: TC-559
type: test
title: "Una crónica dañada o sin almacenamiento no rompe la pantalla"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-559 — Una crónica dañada o sin almacenamiento no rompe la pantalla

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** crónica con texto que no es JSON; navegador con localStorage bloqueado. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** abrir La Senda; empezar y abandonar una senda; repetir sin almacenamiento.
- **Resultado esperado:** con la crónica dañada se avisa, se juega y la crónica se reescribe legible; sin almacenamiento se avisa, se juega hasta el fin y el fin dice que no se pudo guardar la crónica.
- **Evidencia:** `tests/evidence/<fecha>/TC-559/`: `01-cronica-danada.png`, `02-cronica-reescrita.png`, `03-sin-almacenamiento.png`, `04-fin-sin-almacenamiento.png`.
