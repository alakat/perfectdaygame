---
id: TC-516
type: test
title: "Oferta de pacto: ventaja y contrapartida a la vista, aceptar o elegir reliquia"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-compania.spec.ts]
  related: [DEC-054]
---

# TC-516 — Oferta de pacto: ventaja y contrapartida a la vista, aceptar o elegir reliquia

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** el mismo botín de élite (dos reliquias y un pacto). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; leer el pacto; aceptarlo; reinyectar y elegir una reliquia en su lugar.
- **Resultado esperado:** el pacto enseña cada efecto (ventaja y contrapartida) y el aviso de que no se puede quitar; las reliquias se pueden elegir; aceptado, aparece en el grupo «Pactos»; con la reliquia, el pacto no está.
- **Evidencia:** `tests/evidence/<fecha>/TC-516/`: `01-oferta-con-pacto.png`, `02-pacto-aceptado.png`, `03-reliquia-en-lugar-del-pacto.png`.
