---
id: TC-554
type: test
title: "Una unidad aprende una enseñanza en el botín y en el mercado y su ficha lo muestra"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-construccion.spec.ts]
  related: [DEC-057]
---

# TC-554 — Una unidad aprende una enseñanza en el botín y en el mercado y su ficha lo muestra

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** botín de una victoria segura que ofrece una enseñanza y mercado que vende una (semillas probadas a partir de 20261119; provisiones subidas al precio del artículo más caro). Los guardados y la crónica se construyen en `tests/e2e/senda-fixtures.ts` (createRun, applyAction, serializeRun); lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** continuar; elegir la enseñanza del botín para una unidad válida (de legalActions); abrir su ficha; continuar en el mercado, comprar la enseñanza para una unidad válida y abrir su ficha a 390×844.
- **Resultado esperado:** el botín y el mercado muestran qué se enseña; la unidad la guarda en `ensenanzas`, se descuenta el precio, el artículo queda vendido y la ficha lista la enseñanza; sin desplazamiento horizontal.
- **Evidencia:** `tests/evidence/<fecha>/TC-554/`: `01-botin-con-ensenanza.png`, `02-ficha-tras-el-botin.png`, `03-mercado-con-ensenanza.png`, `04-ficha-tras-el-mercado.png`.
