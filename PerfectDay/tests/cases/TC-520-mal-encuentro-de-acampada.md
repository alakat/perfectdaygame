---
id: TC-520
type: test
title: "Acampar al raso: riesgo a la vista y vuelta al mapa con el descanso hecho"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-noche.spec.ts]
  related: [DEC-054]
---

# TC-520 — Acampar al raso: riesgo a la vista y vuelta al mapa con el descanso hecho

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** senda de noche en el mapa; mal encuentro de origen acampada (acampar hasta el alba con `probAlRaso` a 1). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** abrir la pantalla de descansar; continuar el mal encuentro; elegir una opción.
- **Resultado esperado:** cada acampada al raso enseña su riesgo (el alto no); tras el mal encuentro se vuelve al mapa con el reloj y la última acampada que da applyAction y el descanso del tramo gastado.
- **Evidencia:** `tests/evidence/<fecha>/TC-520/`: `01-riesgo-de-acampar-al-raso.png`, `02-mal-encuentro-de-acampada.png`, `03-de-vuelta-en-el-mapa-con-el-descanso-hecho.png`.
