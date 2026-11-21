---
id: TC-461
type: test
title: "Mapa del acto con llegadas de arrivals() y pantalla previa en 390×844"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-042, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-mapa.spec.ts]
  related: [DEC-054]
---

# TC-461 — Mapa del acto con llegadas de arrivals() y pantalla previa en 390×844

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-042]]
- **Datos de prueba:** senda recién creada (semilla 20261119) inyectada; llegadas esperadas de arrivals() en senda-fixtures.ts. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** continuar la senda; comprobar qué paradas se pueden pulsar y los datos de llegada; pasar a 390×844; marchar a la parada elegible.
- **Resultado esperado:** solo las paradas elegibles están activas y, desde R2, solo se pintan las paradas del acto en curso; sus tramos de marcha, reloj, franja y luz de llegada son los de arrivals(); en 390×844 no hay desplazamiento horizontal ni en el mapa ni en la pantalla previa, que enseña el rival, las unidades de su primer asalto y la luz de la batalla.
- **Evidencia:** `tests/evidence/<fecha>/TC-461/`: `01-mapa-del-acto.png`, `02-mapa-en-390.png`, `03-antes-de-la-batalla-en-390.png`.
