---
id: TC-615
type: test
title: "El tooltip se abre con el ratón y con el foco y se cierra con Escape"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-063, ESP-012]
  implemented_by: [tests/e2e/v2-arte.spec.ts]
  related: [DEC-078]
---

# TC-615 — El tooltip se abre con el ratón y con el foco y se cierra con Escape

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-063]] (carril A, ESP-012 §7.1, tarea A1-05)
- **Datos de prueba:** página `?modo=pruebas-ui`; textos de `game/ayuda.ts`.
- **Pasos:** pasar el ratón por el atributo Fuerza y retirarlo; llegar a él con Tab; pulsar Escape; volver a abrirlo con el ratón y pulsar Escape.
- **Resultado esperado:** el tooltip enseña nombre y texto de la tabla única y el desglose añadido; se cierra al retirar el ratón; con el foco se abre y queda enlazado con `aria-describedby`; Escape lo cierra sin perder el foco.
- **Evidencia:** `tests/evidence/<fecha>/TC-615/`: `01-inicio.png`, `02-tooltip-raton.png`, `03-tooltip-foco.png`, `04-fin.png`.
