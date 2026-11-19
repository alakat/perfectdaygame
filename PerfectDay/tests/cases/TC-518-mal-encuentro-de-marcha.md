---
id: TC-518
type: test
title: "Marcha nocturna: riesgo en el mapa y mal encuentro que lleva a la parada"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-noche.spec.ts]
  related: [DEC-054]
---

# TC-518 — Marcha nocturna: riesgo en el mapa y mal encuentro que lleva a la parada

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** senda en el mapa al empezar la franja noche; senda en fase malEncuentro de origen marcha, generada con una copia de la configuración con `probMarchaNocturna` a 1 y el `configHash` real. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** comprobar el riesgo de cada marcha en el mapa; continuar el mal encuentro; leer texto, unidad afectada y opciones; elegir la primera opción disponible.
- **Resultado esperado:** el mapa enseña el porcentaje de riesgo de cada marcha nocturna; la pantalla enseña el texto, la unidad sorteada y las dos opciones; tras elegir, la senda está en la parada de destino con el reloj, las provisiones, los PV, las aflicciones y el modificador que da applyAction.
- **Evidencia:** `tests/evidence/<fecha>/TC-518/`: `01-riesgo-de-la-marcha-nocturna.png`, `02-mal-encuentro-de-marcha.png`, `03-en-la-parada-de-destino.png`.
