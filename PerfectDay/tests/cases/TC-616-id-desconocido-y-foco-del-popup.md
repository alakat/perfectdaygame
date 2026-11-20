---
id: TC-616
type: test
title: "Un id sin icono propio usa el genérico de su grupo; el popup atrapa y devuelve el foco"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-063, REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-arte.spec.ts]
  related: [DEC-078]
---

# TC-616 — Un id sin icono propio usa el genérico de su grupo; el popup atrapa y devuelve el foco

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-063]], [[REQ-099]] (carril A, ESP-012 §7.1, tarea A1-05)
- **Datos de prueba:** página `?modo=pruebas-ui` con el id `ui.recurso.fiebre`, que no existe en la biblioteca.
- **Pasos:** mirar el icono y el tooltip del id desconocido; abrir el popup con el teclado, recorrerlo con Tab y Mayús+Tab y cerrarlo con Escape; abrirlo con el ratón y cerrarlo con el aspa.
- **Resultado esperado:** el icono es el genérico del grupo «recurso» (`ui.recurso.afliccion`, marcado `data-generico`) y el tooltip usa el id como nombre, sin texto; el foco empieza en el aspa, recorre solo los botones del popup en círculo y, al cerrar con Escape o con el aspa, vuelve al botón que lo abrió.
- **Evidencia:** `tests/evidence/<fecha>/TC-616/`: `01-id-desconocido.png`, `02-popup-abierto.png`, `03-popup-cerrado-escape.png`, `04-fin.png`.
