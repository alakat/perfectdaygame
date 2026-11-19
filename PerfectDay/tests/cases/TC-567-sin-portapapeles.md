---
id: TC-567
type: test
title: "Sin portapapeles, el texto se muestra para copiarlo a mano"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-cronica.spec.ts]
  related: [DEC-054]
---

# TC-567 — Sin portapapeles, el texto se muestra para copiarlo a mano

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** navegador sin `navigator.clipboard`. Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; abandonar; pulsar copiar.
- **Resultado esperado:** aparece el aviso de copiar a mano y el texto de shareText queda a la vista.
- **Evidencia:** `tests/evidence/<fecha>/TC-567/`: `01-copia-a-mano.png`.
