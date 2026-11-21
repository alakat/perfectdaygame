---
id: TC-508
type: test
title: "Campamento: acampar muestra coste y cura, avanza el reloj y quita una aflicción"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-508 — Campamento: acampar muestra coste y cura, avanza el reloj y quita una aflicción

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** compañía herida con una aflicción en u1, ante una parada de campamento (la primera elegible convertida en campamento); resultado esperado con applyAction. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; leer la ficha de la acampada larga; acampar; abrir la ficha de u1.
- **Resultado esperado:** la ficha enseña coste, reloj final, tramos, cura, riesgo 0 y que quita aflicciones; tras acampar, la cabecera tiene el reloj, las provisiones y los PV esperados y u1 ya no tiene la aflicción.
- **Evidencia:** `tests/evidence/<fecha>/TC-508/`: `01-campamento-con-sus-descansos.png`, `02-tras-acampar-sin-afliccion.png`.
