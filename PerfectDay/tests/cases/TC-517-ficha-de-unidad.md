---
id: TC-517
type: test
title: "Ficha de unidad desde la cabecera y el despliegue, con su aflicción"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-compania.spec.ts]
  related: [DEC-054]
---

# TC-517 — Ficha de unidad desde la cabecera y el despliegue, con su aflicción

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** senda con una aflicción de la configuración inyectada en u1 (en el mapa y en el despliegue de una victoria segura). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** abrir la ficha de u1 desde la cabecera (también en 390×844); cerrar; abrir la ficha desde el despliegue.
- **Resultado esperado:** la ficha enseña la aflicción con las batallas que le quedan y cómo quitarla, los atributos «ahora» de unitAttrs, la afinidad de luz, y no desplaza la página en 390×844; desde el despliegue enseña lo mismo.
- **Evidencia:** `tests/evidence/<fecha>/TC-517/`: `01-ficha-desde-la-cabecera.png`, `02-ficha-desde-el-despliegue.png`.
