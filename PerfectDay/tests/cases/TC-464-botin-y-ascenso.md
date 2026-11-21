---
id: TC-464
type: test
title: "Botín y ascenso cambian la cabecera y la compañía"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-044, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-batalla.spec.ts]
  related: [DEC-054]
---

# TC-464 — Botín y ascenso cambian la cabecera y la compañía

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** senda en fase botín tras una victoria segura jugada con playBattle y resuelta con resolveBattle; la primera unidad con la Experiencia del umbral de rango 2 (`experiencia.umbrales`); la opción de botín elegida es una que, según el núcleo, cambia provisiones, PV o Experiencia. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** elegir la opción de botín (con unidad si la pide); asignar todos los puntos de ascenso con el primer atributo ofrecido.
- **Resultado esperado:** tras el botín la cabecera cambia y la senda pasa a ascenso; cada punto cambia la pantalla; al terminar, el mapa enseña la unidad en rango 2 y sus atributos suman los puntos asignados.
- **Evidencia:** `tests/evidence/<fecha>/TC-464/`: `01-botin.png`, `02-ascenso-tras-el-botin.png`, `03-mapa-con-la-unidad-ascendida.png`.
